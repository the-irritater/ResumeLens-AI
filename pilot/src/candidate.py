"""
skill_matcher.py — Compare JD keywords against resume content.

Implements three levels of matching:
1. Exact string matching
2. Fuzzy matching (for typos and variations)
3. Semantic similarity matching (optional, requires sentence-transformers)

Produces matched, missing, and partial-match lists with confidence scores.
"""

import re
from src.utils import normalize_for_matching


def match_keywords(
    jd_keywords: dict,
    resume_text: str,
    fuzzy_threshold: int = 80,
    semantic_threshold: float = 0.55,
    use_semantic: bool = True,
) -> dict:
    """
    Compare extracted JD keywords against resume text using multiple
    matching strategies.

    Args:
        jd_keywords: Output from keyword_extractor.extract_keywords().
        resume_text: Cleaned resume text (full text).
        fuzzy_threshold: Minimum fuzzy match ratio (0–100) to count as partial.
        semantic_threshold: Minimum cosine similarity for semantic match.
        use_semantic: Whether to use sentence-transformer semantic matching.

    Returns:
        Dictionary with:
            - matched: list of (keyword, category, method) tuples
            - missing: list of (keyword, category) tuples
            - partial: list of (keyword, category, matched_to, score) tuples
            - by_category: dict with per-category match stats
            - overall_match_rate: float (0–1)
            - jd_action_verbs: list of action verbs from JD
            - resume_action_verbs: list of action verbs found in resume
    """
    resume_lower = normalize_for_matching(resume_text)

    matched = []
    missing = []
    partial = []

    # Process each category
    categories_to_match = ['technical_skills', 'soft_skills', 'tools_platforms']
    category_stats = {}

    for category in categories_to_match:
        keywords_list = jd_keywords.get(category, [])
        cat_matched = 0
        cat_total = len(keywords_list)

        for keyword in keywords_list:
            match_result = _match_single_keyword(
                keyword, resume_lower, fuzzy_threshold
            )

            if match_result['type'] == 'exact':
                matched.append((keyword, category, 'exact'))
                cat_matched += 1
            elif match_result['type'] == 'fuzzy':
                partial.append((
                    keyword, category,
                    match_result['matched_to'],
                    match_result['score']
                ))
                cat_matched += 0.5  # Partial credit
            else:
                missing.append((keyword, category))

        category_stats[category] = {
            'total': cat_total,
            'matched': cat_matched,
            'rate': cat_matched / max(cat_total, 1),
        }

    # Match action verbs separately
    jd_verbs = set(jd_keywords.get('action_verbs', []))
    resume_verbs = _find_action_verbs_in_text(resume_lower, jd_verbs)
    verb_match_rate = len(resume_verbs) / max(len(jd_verbs), 1)

    category_stats['action_verbs'] = {
        'total': len(jd_verbs),
        'matched': len(resume_verbs),
        'rate': verb_match_rate,
    }

    # Semantic matching for missing keywords (if enabled)
    semantic_matches = []
    eligible=[(k,c) for k,c in missing if _evidence(k.lower().strip(),resume_lower) is None]
    if use_semantic and eligible:
        semantic_matches = _semantic_match(
            [kw for kw, _ in eligible],
            resume_text,
            semantic_threshold,
        )
        # Move semantic matches from missing to partial
        semantically_matched_kw = {m['keyword'] for m in semantic_matches}
        new_missing = []
        for kw, cat in missing:
            if kw in semantically_matched_kw:
                sm = next(m for m in semantic_matches if m['keyword'] == kw)
                stats=category_stats[cat]
                stats['matched']+=0.5
                stats['rate']=stats['matched']/stats['total']
                partial.append((kw, cat, sm['matched_to'], sm['similarity']))
            else:
                new_missing.append((kw, cat))
        missing = new_missing

    # Calculate overall match rate
    total_keywords = sum(s['total'] for s in category_stats.values())
    total_matched = sum(s['matched'] for s in category_stats.values())
    overall_rate = total_matched / max(total_keywords, 1)

    return {
        'matched': matched,
        'missing': missing,
        'partial': partial,
        'by_category': category_stats,
        'overall_match_rate': overall_rate,
        'jd_action_verbs': sorted(jd_verbs),
        'resume_action_verbs': sorted(resume_verbs),
        'total_jd_keywords': total_keywords,
        'total_matched': total_matched,
    }



# Use explicit token boundaries including punctuation in language names.
ALIASES = {
    'power bi': ['powerbi','power-bi'], 'excel':['ms excel','microsoft excel'],
    'javascript':['js'], 'typescript':['ts'], 'postgresql':['postgres'],
    'kubernetes':['k8s'], 'machine learning':['ml'], 'aws':['amazon web services'],
    'azure':['microsoft azure'], 'node.js':['nodejs'], 'react':['reactjs','react.js'],
    'scikit-learn':['sklearn'], 'c#':['c sharp'], 'c++':['cpp'],
    'python':['python3'], 'sql':['structured query language']
}

def _evidence(term,text):
    options=[term]+ALIASES.get(term,[])
    pattern=r'(?<![\w+#])(?:'+ '|'.join(map(re.escape,options))+r')(?![\w+#])'
    if term in ('c++','python','java'):
        pattern=pattern.replace(r'(?![\w+#])',r'(?:\d{1,2})?(?![\w+#])')
    seen=False
    for m in re.finditer(pattern,text):
        seen=True
        before=re.split(r'[,;.!?\n]|\b(?:but|however)\b',text[:m.start()])[-1]
        after=text[m.end():]
        if term=='r' and re.match(r'\s*&\s*d\b',after):
            continue
        if re.search(r'\b(?:no|without|never|not(?! only)|lack(?:ing)?|unfamiliar|learning|learn|interested in|considering (?:a )?(?:course|training|certification) (?:in|on)|aspiring to)(?:\s+[\w-]+){0,5}\s*$',before):
            continue
        if re.match(r'\s+(?:is not|not used|not known|planned|only desired|(?:training|course|classes) (?:begins?|starts?|scheduled|planned|will start))\b',after):
            continue
        return m.group()
    return False if seen else None

def _match_single_keyword(
    keyword: str, text_lower: str, fuzzy_threshold: int
) -> dict:
    """
    Try to match a single keyword against resume text.

    Tries exact match first, then fuzzy matching.

    Args:
        keyword: The keyword to find.
        text_lower: Lowercased resume text.
        fuzzy_threshold: Minimum fuzzy ratio for partial match.

    Returns:
        Dict with 'type' ('exact', 'fuzzy', 'none'), and match details.
    """
    kw_lower = keyword.lower().strip()

    hit=_evidence(kw_lower,text_lower)
    if hit:
        return dict(type='exact',matched_to=hit,score=100)
    if hit is False or len(kw_lower)<5:
        return dict(type='none',matched_to='',score=0)
    fuzzy_threshold=max(90,fuzzy_threshold)
    # - Fuzzy match -
    try:
        from rapidfuzz import fuzz

        # Compare against individual words and bigrams in the text
        words = text_lower.split()
        # Check single words
        for word in words:
            ratio = fuzz.ratio(kw_lower, word)
            if ratio >= fuzzy_threshold:
                return {
                    'type': 'fuzzy',
                    'matched_to': word,
                    'score': ratio,
                }

        # Check bigrams (for multi-word keywords)
        if ' ' in kw_lower:
            for i in range(len(words) - 1):
                bigram = f"{words[i]} {words[i+1]}"
                ratio = fuzz.ratio(kw_lower, bigram)
                if ratio >= fuzzy_threshold:
                    return {
                        'type': 'fuzzy',
                        'matched_to': bigram,
                        'score': ratio,
                    }

            # Also try trigrams
            for i in range(len(words) - 2):
                trigram = f"{words[i]} {words[i+1]} {words[i+2]}"
                ratio = fuzz.ratio(kw_lower, trigram)
                if ratio >= fuzzy_threshold:
                    return {
                        'type': 'fuzzy',
                        'matched_to': trigram,
                        'score': ratio,
                    }

    except ImportError:
        pass  # fuzzy matching not available

    return {'type': 'none', 'matched_to': '', 'score': 0}


def _find_action_verbs_in_text(text_lower: str, jd_verbs: set) -> set:
    """
    Find which JD action verbs appear in the resume text.

    Also checks for common verb forms (past tense, gerund).

    Args:
        text_lower: Lowercased resume text.
        jd_verbs: Set of action verbs from the JD.

    Returns:
        Set of matched verbs.
    """
    found = set()
    for verb in jd_verbs:
        verb_lower = verb.lower()
        # Check base form
        if verb_lower in text_lower:
            found.add(verb)
            continue

        # Check common conjugations
        forms = _get_verb_forms(verb_lower)
        for form in forms:
            if form in text_lower:
                found.add(verb)
                break

    return found


def _get_verb_forms(verb: str) -> list[str]:
    """
    Generate common verb forms (past tense, -ing, -ed variations).

    Args:
        verb: Base form of verb.

    Returns:
        List of alternative verb forms.
    """
    forms = []
    if verb.endswith('e'):
        forms.extend([verb + 'd', verb[:-1] + 'ing', verb + 's'])
    elif verb.endswith('y'):
        forms.extend([verb[:-1] + 'ied', verb + 'ing', verb[:-1] + 'ies'])
    else:
        forms.extend([verb + 'ed', verb + 'ing', verb + 's',
                       verb + verb[-1] + 'ed', verb + verb[-1] + 'ing'])
    return forms


# -
# Semantic matching (optional, requires sentence-transformers)
# -

def _semantic_match(
    keywords: list[str],
    resume_text: str,
    threshold: float = 0.55,
) -> list[dict]:
    """
    Use sentence-transformers to find semantic matches between JD keywords
    and resume content, even when exact words differ.

    For example: "data visualization" might semantically match
    "built interactive dashboards and charts".

    Args:
        keywords: List of unmatched JD keywords.
        resume_text: Full resume text.
        threshold: Minimum cosine similarity to count as a match.

    Returns:
        List of dicts with 'keyword', 'matched_to', 'similarity'.
    """
    try:
        from sentence_transformers import SentenceTransformer, util

        # Use a small, fast model
        model = SentenceTransformer('all-MiniLM-L6-v2')

        # Split resume into sentences for granular matching
        sentences = [s.strip() for s in re.split(r'[.\n]', resume_text)
                     if s.strip() and len(s.strip()) > 15]

        if not sentences:
            return []

        # Encode resume sentences
        sentence_embeddings = model.encode(sentences, convert_to_tensor=True)

        matches = []
        for keyword in keywords:
            kw_embedding = model.encode(keyword, convert_to_tensor=True)
            similarities = util.cos_sim(kw_embedding, sentence_embeddings)[0]

            max_sim = similarities.max().item()
            if max_sim >= threshold:
                best_idx = similarities.argmax().item()
                matches.append({
                    'keyword': keyword,
                    'matched_to': sentences[best_idx][:100],  # Truncate
                    'similarity': round(max_sim, 3),
                })

        return matches

    except ImportError:
        # sentence-transformers not available — skip semantic matching
        return []
    except Exception:
        return []

