"""
Phase 4 Verification Suite: Real NLP, Semantic Intelligence, and Agent Synthesis Quality.

Tests:
1. Reusable NLP preprocessing layer with spaCy linguistic parsing.
2. Improved entity extraction with action-verb filtering and concept extraction.
3. Improved actor extraction without unwarranted System Administrator injection.
4. S-V-O action and goal extraction.
5. Semantic similarity and relative ranking of requirement pairs.
6. Multi-domain classification across broad domains.
7. Graceful fallback to General Software System on unknown domains.
8. Canonical DomainBlueprint synthesis and validation integrity.
9. Cross-domain regression tests (Food Delivery, Hospital, E-Commerce, Banking, Library, Placement).
10. Verifying zero College Placement contamination across unrelated domains.
11. Deterministic explainable structural complexity estimator.
12. Propagation to downstream agents (Ada, Atlas, Nova, Flux, Sentinel, Orion, Scribe).
"""

import pytest
from app.ai.nlp_preprocessor import nlp_preprocessor, NLPPreprocessor
from app.ai.semantic_service import semantic_service, SemanticService
from app.ai.complexity_estimator import complexity_estimator
from app.services.blueprint_service import blueprint_service, classify_domain
from app.ai.domain_synthesizer import (
    synthesize_ada_output,
    synthesize_atlas_output,
    synthesize_nova_output,
    synthesize_flux_output,
    synthesize_sentinel_output,
    synthesize_orion_output,
    synthesize_scribe_output
)


# Forbidden College Placement concepts that must NOT appear in unrelated domains
FORBIDDEN_PLACEMENT_TERMS = {
    "student", "placement officer", "placement drive", "recruiter", "cgpa",
    "campus recruitment", "job drive", "eligibility criteria"
}


# =========================================================================
# 1. NLP Preprocessing Tests
# =========================================================================

def test_nlp_preprocessor_structured_extraction():
    text = "Students can register their profiles, apply for placement drives, and attend interviews."
    res = nlp_preprocessor.process(text)

    assert "normalized_text" in res
    assert "sentences" in res
    assert len(res["sentences"]) >= 1
    assert "tokens" in res
    assert len(res["tokens"]) > 0
    assert "candidate_actors" in res
    assert "candidate_entities" in res
    assert "candidate_goals" in res
    assert "domain_signals" in res
    assert res["dominant_domain"] == "Education & Learning Management"


# =========================================================================
# 2. Entity Extraction Tests (Action-Verb Filtering)
# =========================================================================

def test_entity_extraction_filters_action_verbs():
    text = "Build an online food delivery platform where customers can browse menus, order meals, and track deliveries in real time."
    res = nlp_preprocessor.process(text)

    entity_names = [e["name"].lower() for e in res["candidate_entities"]]
    
    # Must NOT extract raw action phrases
    assert "browse" not in entity_names
    assert "track" not in entity_names
    assert "order meal" not in entity_names
    assert "track delivery" not in entity_names

    # Must extract real domain concepts
    assert any("menu" in e for e in entity_names)
    assert any("meal" in e for e in entity_names) or any("delivery" in e for e in entity_names)


# =========================================================================
# 3. Actor Extraction Tests (No Unwarranted System Admin)
# =========================================================================

def test_actor_extraction_no_unwarranted_admin():
    # Prompt with only students - no mention of administrator or management
    text = "Students can submit assignments and view their course grades."
    res = nlp_preprocessor.process(text)

    actor_names = [a["name"].lower() for a in res["candidate_actors"]]
    assert "student" in actor_names
    assert "system administrator" not in actor_names

    # When synthesized into blueprint, it must NOT inject System Administrator if not warranted
    resp = blueprint_service.generate_blueprint(text)
    bp_actors = [a.name.lower() for a in resp.blueprint.actors]
    assert "student" in bp_actors
    assert "system administrator" not in bp_actors


def test_actor_extraction_with_explicit_admin():
    text = "Students apply for courses while administrators review and approve enrollment requests."
    res = nlp_preprocessor.process(text)

    actor_names = [a["name"].lower() for a in res["candidate_actors"]]
    assert "student" in actor_names
    assert any("admin" in a for a in actor_names)


# =========================================================================
# 4. Action and Goal Extraction Tests
# =========================================================================

def test_action_goal_extraction_svo():
    text = "Patients can schedule appointments with doctors, and doctors can update medical records."
    res = nlp_preprocessor.process(text)

    assert len(res["candidate_goals"]) >= 1
    goals_lower = " ".join(res["candidate_goals"]).lower()
    assert "patient" in goals_lower or "doctor" in goals_lower
    assert "appointment" in goals_lower or "record" in goals_lower


# =========================================================================
# 5. Semantic Similarity & Ranking Tests
# =========================================================================

def test_semantic_similarity_positive_vs_negative():
    pos_a = "Students can apply for placement drives."
    pos_b = "Eligible students may submit applications to recruitment drives."
    neg = "Surgeons perform laparoscopic operations in the emergency theatre."

    sim_pos = semantic_service.similarity(pos_a, pos_b)
    sim_neg = semantic_service.similarity(pos_a, neg)

    # Semantically aligned requirements must have strictly higher similarity
    assert sim_pos > sim_neg
    assert sim_pos >= 0.20
    assert sim_neg < 0.15


def test_semantic_ranking():
    query = "Patients can schedule appointments with specialist physicians."
    candidates = [
        "Users book medical consultations with doctors.",
        "Customers purchase clothing items from the online storefront.",
        "Borrowers return overdue books to the public library."
    ]

    ranked = semantic_service.rank_similar(query, candidates)
    # The medical candidate must be ranked first
    assert ranked[0][0] == candidates[0]
    assert ranked[0][1] > ranked[1][1]
    assert ranked[0][1] > ranked[2][1]


def test_requirement_comparison_details():
    req_a = "The system shall validate patient national ID before booking an appointment."
    req_b = "The system shall verify patient identity prior to appointment confirmation."

    cmp = semantic_service.compare_requirements(req_a, req_b)
    assert cmp["similarity_score"] > 0.20
    assert cmp["match_level"] in {"high", "moderate"}
    assert "patient" in cmp["shared_terms"] or "appointment" in cmp["shared_terms"]


# =========================================================================
# 6. Domain Classification Tests
# =========================================================================

@pytest.mark.parametrize("statement, expected_domain", [
    (
        "Patients can schedule appointments with doctors and view prescriptions.",
        "Healthcare & Telemedicine"
    ),
    (
        "Customers browse restaurant menus, place food orders, and track courier delivery.",
        "Food & Beverage Delivery"
    ),
    (
        "Users can browse products in the catalog, add items to cart, and checkout.",
        "E-Commerce & Retail"
    ),
    (
        "Account holders can transfer funds, check savings balance, and apply for loans.",
        "Banking & Financial Services"
    ),
    (
        "Members can search book catalog, borrow novels, and pay late return fees.",
        "Library & Archive Management"
    ),
    (
        "Guests can book hotel rooms, select suites, and check in online.",
        "Hospitality & Hotel Management"
    ),
    (
        "Students register for campus placement drives and apply to recruiters.",
        "Education & Learning Management"
    ),
])
def test_domain_classification_broad_domains(statement, expected_domain):
    domain, _ = classify_domain(statement)
    assert domain == expected_domain


def test_domain_classification_unknown_fallback():
    statement = "Quantum algorithmic compiler optimizing tensor contractions over hypercube graphs."
    domain, _ = classify_domain(statement)
    assert domain == "General Software System"


# =========================================================================
# 7. Canonical Domain Blueprint Tests
# =========================================================================

def test_canonical_blueprint_synthesis_and_validation():
    text = "Warehouse staff can scan barcodes, audit inventory stock, and generate replenishment orders."
    resp = blueprint_service.generate_blueprint(text, project_name="Smart Warehouse")

    bp = resp.blueprint
    assert bp.domain in {"Inventory & Warehouse Management", "Logistics & Supply Chain"}
    assert len(bp.actors) >= 1
    assert len(bp.entities) >= 2
    assert len(bp.workflows) >= 1
    assert len(bp.modules) >= 2
    assert resp.validation.is_valid is True


# =========================================================================
# 8. Cross-Domain Regression Tests (Zero Contamination)
# =========================================================================

def test_regression_food_delivery_no_contamination():
    text = "Build a food delivery platform where customers browse restaurants, order meals, and drivers deliver food."
    resp = blueprint_service.generate_blueprint(text)
    bp = resp.blueprint

    all_terms = " ".join(
        [a.name for a in bp.actors] +
        [e.name for e in bp.entities] +
        [m.name for m in bp.modules] +
        [w.name for w in bp.workflows]
    ).lower()

    for forbidden in FORBIDDEN_PLACEMENT_TERMS:
        assert forbidden not in all_terms, f"Contamination detected in Food Delivery: {forbidden}"


def test_regression_hospital_no_contamination():
    text = "A hospital patient management system allowing doctors to prescribe medication and record vitals."
    resp = blueprint_service.generate_blueprint(text)
    bp = resp.blueprint

    all_terms = " ".join(
        [a.name for a in bp.actors] +
        [e.name for e in bp.entities] +
        [m.name for m in bp.modules]
    ).lower()

    for forbidden in FORBIDDEN_PLACEMENT_TERMS:
        assert forbidden not in all_terms, f"Contamination detected in Hospital: {forbidden}"


def test_regression_ecommerce_no_contamination():
    text = "An e-commerce marketplace where merchants list products and buyers make online purchases."
    resp = blueprint_service.generate_blueprint(text)
    bp = resp.blueprint

    all_terms = " ".join(
        [a.name for a in bp.actors] +
        [e.name for e in bp.entities]
    ).lower()

    for forbidden in FORBIDDEN_PLACEMENT_TERMS:
        assert forbidden not in all_terms, f"Contamination detected in E-Commerce: {forbidden}"


def test_regression_banking_no_contamination():
    text = "A digital banking system allowing customers to transfer money, view account balances, and open deposits."
    resp = blueprint_service.generate_blueprint(text)
    bp = resp.blueprint

    all_terms = " ".join(
        [a.name for a in bp.actors] +
        [e.name for e in bp.entities]
    ).lower()

    for forbidden in FORBIDDEN_PLACEMENT_TERMS:
        assert forbidden not in all_terms, f"Contamination detected in Banking: {forbidden}"


def test_regression_library_no_contamination():
    text = "A public library catalog system where readers can borrow books and librarians manage shelves."
    resp = blueprint_service.generate_blueprint(text)
    bp = resp.blueprint

    all_terms = " ".join(
        [a.name for a in bp.actors] +
        [e.name for e in bp.entities]
    ).lower()

    for forbidden in FORBIDDEN_PLACEMENT_TERMS:
        assert forbidden not in all_terms, f"Contamination detected in Library: {forbidden}"


# =========================================================================
# 9. Explainable Complexity Estimator Tests
# =========================================================================

def test_complexity_estimator_explainable():
    text = "Patients schedule doctor appointments and doctors update medical records."
    resp = blueprint_service.generate_blueprint(text)
    est = complexity_estimator.estimate(resp.blueprint)

    assert "methodology" in est
    assert "Deterministic Structural Heuristic" in est["methodology"]
    assert est["complexity_score"] >= 5.0
    assert est["complexity_level"] in {"Low", "Moderate", "High"}
    assert est["estimated_effort_sprints"] >= 1
    assert "metrics" in est
    assert est["metrics"]["actor_count"] == len(resp.blueprint.actors)
    assert est["metrics"]["entity_count"] == len(resp.blueprint.entities)
    assert len(est["risk_factors"]) >= 1


# =========================================================================
# 10. Downstream Agent Synthesis Propagation Tests (All 8 Agents)
# =========================================================================

def test_agent_synthesis_propagation_all_8_agents():
    project_name = "QuickBite Delivery"
    description = "Online food delivery platform where customers browse restaurants, order meals, and drivers deliver food."

    # 1. Ada
    ada = synthesize_ada_output(project_name, description)
    assert len(ada["functional_requirements"]) > 0
    assert any("customer" in fr["text"].lower() for fr in ada["functional_requirements"])

    # 2. Atlas
    atlas = synthesize_atlas_output(project_name, description)
    assert len(atlas["components"]) >= 3
    assert "architecture_style" in atlas

    # 3. Nova
    nova = synthesize_nova_output(project_name, description)
    assert len(nova["tables"]) >= 2
    # Ensure tables reflect domain entities, not placement drives
    table_names = [t["name"].lower() for t in nova["tables"]]
    for forbidden in ["students", "placement_drives", "recruiters"]:
        assert forbidden not in table_names

    # 4. Flux
    flux = synthesize_flux_output(project_name, description)
    assert len(flux["endpoints"]) >= 4

    # 5. Sentinel
    sentinel = synthesize_sentinel_output(project_name, description)
    assert len(sentinel["threat_model"]) >= 2

    # 6. Orion
    orion = synthesize_orion_output(project_name, description)
    assert len(orion["sprints"]) >= 2

    # 7. Scribe
    scribe = synthesize_scribe_output(project_name, description)
    assert "sections" in scribe and len(scribe["sections"]) >= 5
    assert "document_markdown" in scribe
    assert "Food" in scribe["executive_summary"] or "Delivery" in scribe["executive_summary"]
