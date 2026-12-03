"""
NLP Preprocessing Layer for IntelliDevX Multi-Agent Framework.
Performs linguistic analysis, dependency parsing, tokenization,
POS tagging, noun-chunk extraction, and semantic candidate generation
using the installed spaCy en_core_web_sm pipeline.

Zero hardcoded domain assumptions.
"""

import logging
import re
from typing import Any, Dict, List, Optional, Set, Tuple

logger = logging.getLogger(__name__)

# Broad Domain Lexicons (Signal Markers, NOT fixed templates)
EXPANDED_DOMAIN_SIGNALS: Dict[str, List[str]] = {
    "Healthcare & Telemedicine": [
        "patient", "doctor", "hospital", "appointment", "medical", "clinic", "prescription",
        "health", "physician", "ehr", "treatment", "diagnosis", "nurse", "consultation"
    ],
    "E-Commerce & Retail": [
        "product", "cart", "catalog", "checkout", "shopping", "seller", "inventory",
        "merchant", "merchandise", "storefront", "discount", "order", "item"
    ],
    "Food & Beverage Delivery": [
        "restaurant", "menu", "food", "delivery", "driver", "meal", "cuisine",
        "kitchen", "dish", "eatery", "courier"
    ],
    "Banking & Financial Services": [
        "account", "transaction", "bank", "transfer", "loan", "balance", "deposit",
        "withdrawal", "credit", "debit", "ledger", "financial", "wallet", "fund"
    ],
    "Hospitality & Hotel Management": [
        "hotel", "room", "reservation", "guest", "booking", "checkin", "checkout",
        "suite", "amenities", "lodging", "stay"
    ],
    "Library & Archive Management": [
        "book", "member", "library", "borrowing", "return", "librarian", "catalog",
        "edition", "shelf", "isbn", "borrower"
    ],
    "Education & Learning Management": [
        "student", "course", "teacher", "instructor", "class", "assignment", "grade",
        "lecture", "quiz", "curriculum", "placement", "campus", "recruiter", "drive", "academic"
    ],
    "Logistics & Supply Chain": [
        "shipment", "warehouse", "freight", "carrier", "tracking", "cargo", "fleet",
        "dispatch", "supplier", "consignment", "package"
    ],
    "Real Estate & Property": [
        "property", "tenant", "landlord", "lease", "rental", "listing", "apartment",
        "mortgage", "realtor", "realty"
    ],
    "Event Management & Ticketing": [
        "event", "ticket", "attendee", "venue", "organizer", "conference", "session",
        "seat", "registration", "sponsor"
    ],
    "Inventory & Warehouse Management": [
        "stock", "inventory", "warehouse", "bin", "sku", "reorder", "quantity",
        "replenishment", "barcode", "audit"
    ]
}

# Domain-neutral stop words and noise filters
CORE_STOP_WORDS: Set[str] = {
    'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are',
    'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but',
    'by', 'can', 'could', 'did', 'do', 'does', 'doing', 'down', 'during', 'each', 'few', 'for',
    'from', 'further', 'had', 'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'him', 'his',
    'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'me', 'more', 'most', 'my', 'myself',
    'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought', 'our', 'ours',
    'out', 'over', 'own', 'same', 'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the',
    'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those',
    'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when',
    'where', 'which', 'while', 'who', 'whom', 'why', 'with', 'would', 'you', 'your', 'yours',
    'build', 'develop', 'create', 'system', 'application', 'platform', 'management', 'service',
    'software', 'solution', 'app', 'tool', 'allow', 'allows', 'help', 'helps', 'enable', 'enables',
    'based', 'web', 'online', 'users', 'user', 'provide', 'provides', 'support', 'supports',
    'feature', 'features', 'module', 'modules', 'functionality', 'requirement', 'requirements',
    'way', 'things', 'stuff', 'item', 'items', 'etc', 'various', 'different', 'process', 'operation'
}

# Administrative / privileged role indicators
ADMIN_INDICATORS: Set[str] = {
    "admin", "administrator", "manager", "officer", "supervisor", "moderator",
    "coordinator", "director", "staff", "librarian", "operator"
}

# Known human actor noun endings
ACTOR_SUFFIXES = ("er", "or", "ist", "ant", "ent", "ian", "ee")


def singularize(word: str) -> str:
    """Accurate English rule-based singularizer."""
    w = word.lower()
    if w.endswith("ies") and len(w) > 4:
        return w[:-3] + "y"
    if w.endswith("ves") and len(w) > 4:
        if w in {"knives", "wives", "lives"}:
            return w[:-3] + "fe"
        if w in {"leaves", "thieves", "halves", "calves", "shelves", "wolves"}:
            return w[:-3] + "f"
        return w[:-1]
    if w.endswith("sses") or w.endswith("shes") or w.endswith("ches") or w.endswith("xes") or w.endswith("zes"):
        return w[:-2]
    if w.endswith("s") and not w.endswith("ss") and not w.endswith("us") and not w.endswith("is") and len(w) > 3:
        return w[:-1]
    return w


def clean_phrase(text: str) -> str:
    """Removes special characters and normalizes spaces."""
    cleaned = re.sub(r'[^a-zA-Z0-9\s\-]', ' ', text)
    return re.sub(r'\s+', ' ', cleaned).strip()


class NLPPreprocessor:
    """
    Singleton spaCy NLP pipeline manager providing tokenization, POS tagging,
    dependency relations, noun-chunk analysis, and structured candidate extraction.
    """
    _instance: Optional['NLPPreprocessor'] = None
    _nlp: Any = None

    def __new__(cls) -> 'NLPPreprocessor':
        if cls._instance is None:
            cls._instance = super(NLPPreprocessor, cls).__new__(cls)
            cls._instance._load_spacy()
        return cls._instance

    def _load_spacy(self) -> None:
        try:
            import spacy
            self._nlp = spacy.load("en_core_web_sm")
            logger.info("NLPPreprocessor: Successfully initialized spaCy en_core_web_sm model.")
        except Exception as exc:
            logger.warning(f"NLPPreprocessor: Failed to load spaCy model ({exc}). Fallback to regex will be used.")
            self._nlp = None

    @property
    def is_spacy_loaded(self) -> bool:
        return self._nlp is not None

    def process(self, problem_statement: str) -> Dict[str, Any]:
        """
        Processes natural language problem statement into rich, structured NLP representations.
        """
        raw_text = problem_statement or ""
        normalized_text = clean_phrase(raw_text)

        if not normalized_text:
            return self._empty_result(raw_text)

        if self._nlp:
            return self._process_with_spacy(raw_text, normalized_text)
        else:
            return self._process_with_regex(raw_text, normalized_text)

    def _process_with_spacy(self, raw_text: str, normalized_text: str) -> Dict[str, Any]:
        doc = self._nlp(raw_text)

        sentences = [sent.text.strip() for sent in doc.sents if sent.text.strip()]
        
        tokens_info: List[Dict[str, Any]] = []
        for token in doc:
            if not token.is_space and not token.is_punct:
                tokens_info.append({
                    "text": token.text,
                    "lemma": token.lemma_.lower(),
                    "pos": token.pos_,
                    "tag": token.tag_,
                    "dep": token.dep_,
                    "head": token.head.text,
                    "is_stop": token.is_stop or token.lower_ in CORE_STOP_WORDS
                })

        # 1. Linguistic Actor Extraction
        candidate_actors = self._extract_actors_spacy(doc)

        # 2. Linguistic Entity Extraction (filtering action fragments)
        candidate_entities = self._extract_entities_spacy(doc, candidate_actors)

        # 3. Action / Goal Extraction (S-V-O and verb-head dependency analysis)
        candidate_actions, candidate_goals = self._extract_actions_and_goals_spacy(doc, candidate_actors, candidate_entities)

        # 4. Constraints & Business Rules identification
        constraints, business_rules = self._extract_rules_and_constraints(sentences)

        # 5. Domain Signal Density
        domain_signals, dominant_domain = self._compute_domain_signals(doc)

        return {
            "raw_text": raw_text,
            "normalized_text": normalized_text,
            "sentences": sentences,
            "tokens": tokens_info,
            "noun_phrases": [chunk.text.strip() for chunk in doc.noun_chunks if len(chunk.text.strip()) > 2],
            "candidate_actors": candidate_actors,
            "candidate_entities": candidate_entities,
            "candidate_actions": candidate_actions,
            "candidate_goals": candidate_goals,
            "constraints": constraints,
            "business_rules": business_rules,
            "domain_signals": domain_signals,
            "dominant_domain": dominant_domain,
            "parser": "spacy_en_core_web_sm"
        }

    def _extract_actors_spacy(self, doc: Any) -> List[Dict[str, Any]]:
        """
        Extracts plausible actors based on subject roles (nsubj, nsubjpass),
        agentive suffixes (-er, -or, etc.), and prepositional agent patterns ('by X').
        """
        actors: List[Dict[str, Any]] = []
        seen_names: Set[str] = set()

        for token in doc:
            # Subject or agent preposition target
            is_subject = token.dep_ in {"nsubj", "nsubjpass"}
            is_agent = token.dep_ == "pobj" and token.head.text.lower() == "by"
            is_for_actor = token.dep_ == "pobj" and token.head.text.lower() == "for" and token.pos_ in {"NOUN", "PROPN"}

            if (is_subject or is_agent or is_for_actor) and token.pos_ in {"NOUN", "PROPN"}:
                word = token.text.strip()
                lemma = token.lemma_.strip().lower()
                sing = singularize(word).capitalize()
                sing_lower = sing.lower()

                if sing_lower in CORE_STOP_WORDS or len(sing) < 3:
                    continue

                # Plausibility check: does it look like an agent / role / person / organization?
                is_admin = any(adm in sing_lower for adm in ADMIN_INDICATORS)
                has_suffix = any(sing_lower.endswith(sfx) for sfx in ACTOR_SUFFIXES)
                is_explicit_org = sing_lower in {"company", "organization", "agency", "hospital", "bank", "restaurant", "client", "system"}

                # Subject verbs typically associated with human/actor actions
                head_verb = token.head.lemma_.lower() if token.head.pos_ == "VERB" else ""
                actor_verbs = {"apply", "register", "manage", "order", "book", "browse", "view", "cancel", "upload", "submit", "pay", "login", "create", "update"}
                has_actor_verb = head_verb in actor_verbs

                if is_admin or has_suffix or is_explicit_org or has_actor_verb or is_subject:
                    # Check for compound nouns (e.g. "Placement Officer", "Store Manager")
                    full_name = sing
                    for left in token.lefts:
                        if left.dep_ == "compound" and left.pos_ in {"NOUN", "PROPN"}:
                            full_name = f"{left.text.capitalize()} {sing}"
                            break

                    key = full_name.lower()
                    if key not in seen_names:
                        seen_names.add(key)
                        role_type = "administrative" if is_admin else ("external" if is_explicit_org and "system" not in key else "human")
                        actors.append({
                            "name": full_name,
                            "role": full_name,
                            "type": role_type,
                            "evidence": f"Subject of '{token.head.text}'" if is_subject else f"Agent of '{token.head.text}'",
                            "confidence": 0.88 if (is_admin or has_suffix or is_explicit_org) else 0.75
                        })

        return actors

    def _extract_entities_spacy(self, doc: Any, candidate_actors: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Extracts substantive domain entities while strictly filtering out action verbs,
        vague modifiers, and action fragments (e.g., 'Track Delivery' -> 'Delivery', 'Order Meals' -> 'Meal').
        """
        actor_names_lower = {a["name"].lower() for a in candidate_actors}
        actor_words_lower = set()
        for a in candidate_actors:
            actor_words_lower.update(a["name"].lower().split())

        entities: List[Dict[str, Any]] = []
        seen_entities: Set[str] = set()

        # Action / verb indicators to strip from entity candidates
        action_verbs = {
            "track", "order", "browse", "view", "apply", "attend", "manage", "create",
            "update", "delete", "make", "send", "receive", "process", "handle", "login",
            "register", "book", "search", "upload", "download", "pay", "checkout"
        }

        # 1. Dependency-driven direct objects, prepositional objects, attribute nouns
        for token in doc:
            if token.pos_ in {"VERB", "AUX"} or token.tag_.startswith("VB"):
                continue

            if token.dep_ in {"dobj", "pobj", "attr"} and token.pos_ in {"NOUN", "PROPN"}:
                sing = singularize(token.text).capitalize()
                sing_lower = sing.lower()

                if sing_lower in CORE_STOP_WORDS or sing_lower in action_verbs or len(sing) < 3:
                    continue
                if sing_lower in actor_names_lower or sing_lower in actor_words_lower:
                    continue

                # Check if preceded by compound noun (e.g., "Placement Drive", "Patient Record")
                full_name = sing
                for left in token.lefts:
                    if left.dep_ in {"compound", "amod"} and left.pos_ in {"NOUN", "PROPN", "ADJ"}:
                        left_sing = singularize(left.text).capitalize()
                        if left_sing.lower() not in CORE_STOP_WORDS and left_sing.lower() not in action_verbs:
                            full_name = f"{left_sing} {sing}"
                            break

                key = full_name.lower()
                if key not in seen_entities and key not in actor_names_lower:
                    seen_entities.add(key)
                    entities.append({
                        "name": full_name,
                        "normalized_name": full_name.replace(" ", "_").lower(),
                        "category": "core_domain_entity",
                        "source_phrase": token.text,
                        "confidence": 0.90
                    })

        # 2. Extract noun chunks for domain terms not captured in simple direct objects
        for chunk in doc.noun_chunks:
            # Filter out non-nouns and action verbs
            sub_tokens = [
                t for t in chunk 
                if t.pos_ in {"NOUN", "PROPN"} 
                and t.lower_ not in CORE_STOP_WORDS 
                and t.lemma_.lower() not in action_verbs
                and not t.tag_.startswith("VB")
            ]
            if not sub_tokens:
                continue

            head = sub_tokens[-1]
            head_sing = singularize(head.text).capitalize()
            if head_sing.lower() in CORE_STOP_WORDS or head_sing.lower() in action_verbs or len(head_sing) < 3:
                continue

            # Build clean compound term
            compound_parts = [singularize(t.text).capitalize() for t in sub_tokens]
            if len(compound_parts) <= 3:
                cand_name = " ".join(compound_parts)
                cand_lower = cand_name.lower()
                if cand_lower not in seen_entities and cand_lower not in actor_names_lower and cand_lower not in actor_words_lower:
                    if not head_sing.lower().endswith("ing"):
                        seen_entities.add(cand_lower)
                        entities.append({
                            "name": cand_name,
                            "normalized_name": cand_name.replace(" ", "_").lower(),
                            "category": "domain_concept",
                            "source_phrase": chunk.text,
                            "confidence": 0.85
                        })

        return entities

    def _extract_actions_and_goals_spacy(
        self,
        doc: Any,
        candidate_actors: List[Dict[str, Any]],
        candidate_entities: List[Dict[str, Any]]
    ) -> Tuple[List[Dict[str, Any]], List[str]]:
        """
        Extracts Subject-Verb-Object action triplets and synthesizes goals.
        """
        actions: List[Dict[str, Any]] = []
        goals: List[str] = []
        seen_goals: Set[str] = set()

        for token in doc:
            if token.pos_ == "VERB" and token.dep_ not in {"aux", "auxpass"}:
                verb_lemma = token.lemma_.lower()
                if verb_lemma in {"be", "have", "do"}:
                    continue

                # Find Subject
                subjects = [w.text for w in token.lefts if w.dep_ in {"nsubj", "nsubjpass"} and w.pos_ in {"NOUN", "PROPN"}]
                # If subject not on left, look up tree or use primary candidate actor
                subj_name = singularize(subjects[0]).capitalize() if subjects else (candidate_actors[0]["name"] if candidate_actors else "User")

                # Find Objects (direct object or prepositional object)
                objects = [w.text for w in token.rights if w.dep_ in {"dobj", "attr"} and w.pos_ in {"NOUN", "PROPN"}]
                prep_objects = []
                for child in token.rights:
                    if child.dep_ == "prep":
                        for pchild in child.rights:
                            if pchild.dep_ == "pobj" and pchild.pos_ in {"NOUN", "PROPN"}:
                                prep_objects.append(pchild.text)

                target_obj = None
                if objects:
                    target_obj = singularize(objects[0]).capitalize()
                elif prep_objects:
                    target_obj = singularize(prep_objects[0]).capitalize()

                if target_obj and target_obj.lower() not in CORE_STOP_WORDS:
                    action_tuple = {
                        "subject": subj_name,
                        "verb": verb_lemma,
                        "object": target_obj,
                        "context": f"{subj_name} {token.text} {target_obj}"
                    }
                    actions.append(action_tuple)

                    goal_str = f"Enable {subj_name} to {verb_lemma} {target_obj.lower()}"
                    if goal_str.lower() not in seen_goals:
                        seen_goals.add(goal_str.lower())
                        goals.append(goal_str)

        return actions, goals

    def _extract_rules_and_constraints(self, sentences: List[str]) -> Tuple[List[str], List[str]]:
        """
        Identifies constraint statements and business rules from sentence patterns.
        """
        constraints: List[str] = []
        business_rules: List[str] = []

        constraint_markers = ["must", "cannot", "shall not", "restricted to", "under", "within", "at most", "at least", "latency", "securely"]
        rule_markers = ["if", "when", "only if", "unless", "upon", "after", "must be approved", "eligible", "subject to"]

        for sent in sentences:
            sent_clean = sent.strip()
            sent_lower = sent_clean.lower()
            if any(marker in sent_lower for marker in constraint_markers):
                constraints.append(sent_clean)
            elif any(marker in sent_lower for marker in rule_markers):
                business_rules.append(sent_clean)

        return constraints, business_rules

    def _compute_domain_signals(self, doc: Any) -> Tuple[Dict[str, float], str]:
        """
        Computes normalized signal density across known domains.
        Returns (signals_dict, dominant_domain).
        """
        lemmas = [token.lemma_.lower() for token in doc if not token.is_stop and not token.is_punct]
        scores: Dict[str, float] = {}

        for domain, keywords in EXPANDED_DOMAIN_SIGNALS.items():
            match_count = sum(1 for lemma in lemmas if lemma in keywords or singularize(lemma) in keywords)
            if match_count > 0:
                # Density score
                scores[domain] = round(match_count / max(len(lemmas), 1), 4)

        if scores:
            dominant = max(scores, key=scores.get)
            return scores, dominant
        return {}, "General Software System"

    def _process_with_regex(self, raw_text: str, normalized_text: str) -> Dict[str, Any]:
        """Regex-based fallback if spaCy is not available."""
        sentences = [s.strip() for s in re.split(r'[.!?]+', raw_text) if len(s.strip()) > 3]
        words = re.findall(r'\b[a-zA-Z]{3,}\b', raw_text)
        filtered = [w for w in words if w.lower() not in CORE_STOP_WORDS]

        actors: List[Dict[str, Any]] = []
        entities: List[Dict[str, Any]] = []
        seen = set()

        for w in filtered:
            sing = singularize(w).capitalize()
            sing_lower = sing.lower()
            if sing_lower in seen:
                continue
            seen.add(sing_lower)

            if any(sing_lower.endswith(sfx) for sfx in ACTOR_SUFFIXES) or any(adm in sing_lower for adm in ADMIN_INDICATORS):
                actors.append({
                    "name": sing,
                    "role": sing,
                    "type": "administrative" if any(adm in sing_lower for adm in ADMIN_INDICATORS) else "human",
                    "evidence": "Regex actor heuristic",
                    "confidence": 0.70
                })
            else:
                entities.append({
                    "name": sing,
                    "normalized_name": sing_lower,
                    "category": "core_domain_entity",
                    "source_phrase": w,
                    "confidence": 0.70
                })

        scores: Dict[str, float] = {}
        for domain, keywords in EXPANDED_DOMAIN_SIGNALS.items():
            count = sum(1 for w in filtered if w.lower() in keywords or singularize(w.lower()) in keywords)
            if count > 0:
                scores[domain] = round(count / max(len(filtered), 1), 4)

        dominant = max(scores, key=scores.get) if scores else "General Software System"

        return {
            "raw_text": raw_text,
            "normalized_text": normalized_text,
            "sentences": sentences,
            "tokens": [{"text": w, "lemma": w.lower(), "pos": "NOUN", "tag": "NN", "dep": "dep", "head": "", "is_stop": False} for w in filtered],
            "noun_phrases": [e["name"] for e in entities],
            "candidate_actors": actors,
            "candidate_entities": entities,
            "candidate_actions": [],
            "candidate_goals": [f"Automate operations for {e['name']}" for e in entities[:3]],
            "constraints": [],
            "business_rules": [],
            "domain_signals": scores,
            "dominant_domain": dominant,
            "parser": "regex_fallback"
        }

    def _empty_result(self, raw_text: str) -> Dict[str, Any]:
        return {
            "raw_text": raw_text,
            "normalized_text": "",
            "sentences": [],
            "tokens": [],
            "noun_phrases": [],
            "candidate_actors": [],
            "candidate_entities": [],
            "candidate_actions": [],
            "candidate_goals": [],
            "constraints": [],
            "business_rules": [],
            "domain_signals": {},
            "dominant_domain": "General Software System",
            "parser": "none"
        }


# Global preprocessor singleton instance
nlp_preprocessor = NLPPreprocessor()
