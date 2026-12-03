"""
Dedicated Comprehensive Test Suite for Phase 2 Canonical Domain Blueprint.
Validates all 15 required test scenarios:
1. College Placement
2. Hospital Appointment
3. E-Commerce
4. Food Delivery
5. Banking
6. Hotel Booking
7. Library Management
8. Education/LMS
9. Unknown / General Software domain
10. Very short problem statement
11. Malformed Gemini response
12. Gemini rate-limit / unavailable fallback
13. Duplicate entities handling
14. Invalid relationship references
15. Empty/missing input handling
PLUS Critical Regression Test: Assert no unrelated College Placement concepts (Placement Drive, Placement Officer, Recruiter, Student Profile) appear for non-college domains.
"""

from unittest.mock import MagicMock
import pytest
from app.ai.gemini_client import GeminiClient, GeminiClientError
from app.schemas.blueprint import (
    Actor,
    Entity,
    Relationship,
    Workflow,
    DomainBlueprint,
    BlueprintValidationResult
)
from app.services.blueprint_service import (
    BlueprintService,
    classify_domain,
    validate_blueprint,
    DomainIndependentFallbackSynthesizer
)


@pytest.fixture
def fallback_synthesizer():
    return DomainIndependentFallbackSynthesizer()


@pytest.fixture
def blueprint_service_mocked():
    # Blueprint service without Gemini (forcing deterministic fallback)
    mock_client = MagicMock(spec=GeminiClient)
    mock_client.is_configured = False
    return BlueprintService(client=mock_client)


# ---------------------------------------------------------------------------
# TEST 1: College Placement
# ---------------------------------------------------------------------------
def test_01_college_placement(fallback_synthesizer):
    statement = "Build a college placement management system where students apply for placement drives and officers coordinate recruiters."
    bp = fallback_synthesizer.synthesize(statement, "College Placement System")
    assert bp is not None
    assert "Education" in bp.domain or "Learning" in bp.domain
    actor_names = [a.name.lower() for a in bp.actors]
    assert any("student" in a for a in actor_names)
    assert any("officer" in a or "recruiter" in a or "admin" in a for a in actor_names)
    assert len(bp.entities) >= 2


# ---------------------------------------------------------------------------
# TEST 2: Hospital Appointment
# ---------------------------------------------------------------------------
def test_02_hospital_appointment(fallback_synthesizer):
    statement = "Build a hospital appointment system where patients book appointments with doctors and doctors manage schedules."
    bp = fallback_synthesizer.synthesize(statement, "Hospital Appointment System")
    assert "Healthcare" in bp.domain
    actor_names = [a.name.lower() for a in bp.actors]
    assert any("patient" in a for a in actor_names)
    assert any("doctor" in a or "admin" in a for a in actor_names)
    entity_names = [e.name.lower() for e in bp.entities]
    assert any("appointment" in e for e in entity_names)

    # CRITICAL REGRESSION TEST
    for entity in bp.entities:
        assert "placement drive" not in entity.name.lower()
        assert "recruiter" not in entity.name.lower()
        assert "student profile" not in entity.name.lower()
    for actor in bp.actors:
        assert "placement officer" not in actor.name.lower()
        assert "recruiter" not in actor.name.lower()


# ---------------------------------------------------------------------------
# TEST 3: E-Commerce
# ---------------------------------------------------------------------------
def test_03_ecommerce(fallback_synthesizer):
    statement = "Build an e-commerce platform where customers browse products, add products to cart, place orders and make payments."
    bp = fallback_synthesizer.synthesize(statement, "E-Commerce Platform")
    assert "E-Commerce" in bp.domain or "Retail" in bp.domain
    actor_names = [a.name.lower() for a in bp.actors]
    assert any("customer" in a for a in actor_names)
    entity_names = [e.name.lower() for e in bp.entities]
    assert any("product" in e for e in entity_names)
    assert any("cart" in e or "order" in e or "payment" in e for e in entity_names)

    # CRITICAL REGRESSION TEST
    for a in bp.actors:
        assert "student" not in a.name.lower()
        assert "placement officer" not in a.name.lower()


# ---------------------------------------------------------------------------
# TEST 4: Food Delivery
# ---------------------------------------------------------------------------
def test_04_food_delivery(fallback_synthesizer):
    statement = "Build a food delivery application where customers order food from restaurants and track deliveries."
    bp = fallback_synthesizer.synthesize(statement, "Food Delivery App")
    assert "Food" in bp.domain or "Delivery" in bp.domain
    actor_names = [a.name.lower() for a in bp.actors]
    assert any("customer" in a for a in actor_names)
    entity_names = [e.name.lower() for e in bp.entities]
    assert any("restaurant" in e or "food" in e or "delivery" in e or "order" in e for e in entity_names)

    # CRITICAL REGRESSION TEST
    for entity in bp.entities:
        assert "placement" not in entity.name.lower()
        assert "student" not in entity.name.lower()


# ---------------------------------------------------------------------------
# TEST 5: Banking
# ---------------------------------------------------------------------------
def test_05_banking(fallback_synthesizer):
    statement = "Build a banking application where customers manage accounts, view balance, and transfer money."
    bp = fallback_synthesizer.synthesize(statement, "Banking Application")
    assert "Banking" in bp.domain or "Financial" in bp.domain
    actor_names = [a.name.lower() for a in bp.actors]
    assert any("customer" in a for a in actor_names)
    entity_names = [e.name.lower() for e in bp.entities]
    assert any("account" in e or "balance" in e or "transfer" in e or "money" in e for e in entity_names)

    # CRITICAL REGRESSION TEST
    for entity in bp.entities:
        assert "placement" not in entity.name.lower()


# ---------------------------------------------------------------------------
# TEST 6: Hotel Booking
# ---------------------------------------------------------------------------
def test_06_hotel_booking(fallback_synthesizer):
    statement = "Build a hotel booking platform where guests reserve rooms, check in online, and manage reservations."
    bp = fallback_synthesizer.synthesize(statement, "Hotel Booking Platform")
    assert "Hospitality" in bp.domain or "Hotel" in bp.domain
    actor_names = [a.name.lower() for a in bp.actors]
    assert any("guest" in a or "admin" in a for a in actor_names)
    entity_names = [e.name.lower() for e in bp.entities]
    assert any("room" in e or "reservation" in e or "hotel" in e for e in entity_names)


# ---------------------------------------------------------------------------
# TEST 7: Library Management
# ---------------------------------------------------------------------------
def test_07_library_management(fallback_synthesizer):
    statement = "Build a library system where members borrow books, search catalog, and return borrowed items."
    bp = fallback_synthesizer.synthesize(statement, "Library System")
    assert "Library" in bp.domain or "Archive" in bp.domain
    actor_names = [a.name.lower() for a in bp.actors]
    assert any("member" in a or "librarian" in a or "admin" in a for a in actor_names)
    entity_names = [e.name.lower() for e in bp.entities]
    assert any("book" in e or "catalog" in e or "borrow" in e for e in entity_names)


# ---------------------------------------------------------------------------
# TEST 8: Education / LMS
# ---------------------------------------------------------------------------
def test_08_education_lms(fallback_synthesizer):
    statement = "Build a learning management platform where students enroll in courses, submit assignments, and take quizzes."
    bp = fallback_synthesizer.synthesize(statement, "LMS Platform")
    assert "Education" in bp.domain or "Learning" in bp.domain
    actor_names = [a.name.lower() for a in bp.actors]
    assert any("student" in a for a in actor_names)
    entity_names = [e.name.lower() for e in bp.entities]
    assert any("course" in e or "assignment" in e or "quiz" in e for e in entity_names)


# ---------------------------------------------------------------------------
# TEST 9: Unknown / General Software Domain
# ---------------------------------------------------------------------------
def test_09_unknown_general_domain(fallback_synthesizer):
    statement = "Build a telemetry collector that captures sensor signals, monitors bandwidth frequencies, and aggregates packets."
    bp = fallback_synthesizer.synthesize(statement, "Sensor Telemetry System")
    assert bp.domain == "General Software System"
    assert len(bp.actors) >= 1
    assert len(bp.entities) >= 1
    # Derived from actual text words
    entity_names = [e.name.lower() for e in bp.entities]
    assert any("sensor" in e or "signal" in e or "packet" in e or "bandwidth" in e or "telemetry" in e for e in entity_names)


# ---------------------------------------------------------------------------
# TEST 10: Very Short Problem Statement
# ---------------------------------------------------------------------------
def test_10_very_short_statement(fallback_synthesizer):
    statement = "Manage tasks."
    bp = fallback_synthesizer.synthesize(statement, "Task Manager")
    assert bp is not None
    assert len(bp.actors) >= 1
    assert len(bp.entities) >= 1
    validation = validate_blueprint(bp)
    assert validation.is_valid is True


# ---------------------------------------------------------------------------
# TEST 11: Malformed Gemini Response (Handled via Fallback)
# ---------------------------------------------------------------------------
def test_11_malformed_gemini_response():
    mock_client = MagicMock(spec=GeminiClient)
    mock_client.is_configured = True
    mock_client.generate_structured_json.return_value = {
        "corrupted_key": "unusable output missing all required blueprint fields"
    }
    svc = BlueprintService(client=mock_client)
    res = svc.generate_blueprint(
        problem_statement="Build a fitness tracker where athletes log workouts.",
        project_name="Fitness Tracker"
    )
    assert res is not None
    assert res.generation_source == "nlp_fallback"
    assert res.blueprint.domain != ""
    assert len(res.blueprint.actors) >= 1
    assert res.validation.is_valid is True


# ---------------------------------------------------------------------------
# TEST 12: Gemini Rate-Limit / Unavailable Fallback
# ---------------------------------------------------------------------------
def test_12_gemini_rate_limit_fallback():
    mock_client = MagicMock(spec=GeminiClient)
    mock_client.is_configured = True
    mock_client.generate_structured_json.side_effect = GeminiClientError("HTTP 429: Resource exhausted")

    svc = BlueprintService(client=mock_client)
    res = svc.generate_blueprint(
        problem_statement="Build a real estate listing platform where landlords post apartments and tenants submit applications.",
        project_name="Real Estate Portal"
    )
    assert res.generation_source == "nlp_fallback"
    assert "Real Estate" in res.blueprint.domain
    actor_names = [a.name.lower() for a in res.blueprint.actors]
    assert any("landlord" in a or "tenant" in a or "admin" in a for a in actor_names)
    assert res.validation.is_valid is True


# ---------------------------------------------------------------------------
# TEST 13: Duplicate Entities Handled Gracefully
# ---------------------------------------------------------------------------
def test_13_duplicate_entities_validation():
    from app.schemas.blueprint import Goal, Module
    bp = DomainBlueprint(
        problem_statement="A system test.",
        domain="General Software System",
        domain_description="Desc",
        actors=[Actor(id="ACT-001", name="User", description="Primary user")],
        goals=[Goal(id="GOL-001", name="Goal", description="Desc")],
        modules=[Module(id="MOD-001", name="Module", description="Desc", responsibilities=[])],
        entities=[
            Entity(id="ENT-001", name="Item", description="First item"),
            Entity(id="ENT-002", name="Item", description="Duplicate item")
        ],
        relationships=[],
        workflows=[Workflow(id="WF-001", name="Flow", description="Desc", actor="User", steps=["Step 1"])],
        business_rules=[],
        constraints=[]
    )
    val = validate_blueprint(bp)
    assert any("Duplicate entity name detected" in w for w in val.warnings)


# ---------------------------------------------------------------------------
# TEST 14: Invalid Relationship References Detected
# ---------------------------------------------------------------------------
def test_14_invalid_relationship_references():
    from app.schemas.blueprint import Goal, Module
    bp = DomainBlueprint(
        problem_statement="A system test.",
        domain="General Software System",
        domain_description="Desc",
        actors=[Actor(id="ACT-001", name="User", description="Primary user")],
        goals=[Goal(id="GOL-001", name="Goal", description="Desc")],
        modules=[Module(id="MOD-001", name="Module", description="Desc", responsibilities=[])],
        entities=[Entity(id="ENT-001", name="Order", description="Order")],
        relationships=[
            Relationship(
                id="REL-001",
                from_entity="Order",
                to_entity="NonExistentGhostEntity",
                relationship="links_to",
                cardinality="1:N",
                description="Ghost link"
            )
        ],
        workflows=[Workflow(id="WF-001", name="Flow", description="Desc", actor="User", steps=["Step 1"])],
        business_rules=[],
        constraints=[]
    )
    val = validate_blueprint(bp)
    assert any("NonExistentGhostEntity" in w for w in val.warnings)



# ---------------------------------------------------------------------------
# TEST 15: Empty / Missing Input Handling
# ---------------------------------------------------------------------------
def test_15_empty_missing_input(blueprint_service_mocked):
    res = blueprint_service_mocked.generate_blueprint(
        problem_statement="",
        project_name="Empty Project"
    )
    assert res is not None
    assert res.generation_source == "nlp_fallback"
    assert res.validation.is_valid is True
    assert any("empty" in w.lower() for w in res.validation.warnings)
