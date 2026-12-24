# Related experience review

Open the demo and choose **Load example** then **Compare skills**. The report shows 7/8 terms. A line about grouping customers is suggested for customer segmentation. Expand the evidence and check what you actually did before adding the term.

The browser uses a small supervised nearest-neighbour classifier. It compares unique words with TF-IDF cosine similarity against 36 synthetic phrases across 12 analytics skills. Each suggestion must share two terms, score at least 0.54 and beat the next class by 0.09. These are experimental thresholds. The app runs locally and never adds inferred skills to the keyword score. Prompts are written templates.

## Checks

Run npm test, node tests/diagnostic.mjs and node tests/paraphrases.mjs from the project root.

- 28 unit cases passed.
- Direct matching improved from 37 to 40 correct on 40 development examples after filtering future intentions, recruitment language and seminar attendance.
- The separate 24-example review set initially yielded 11 true positives, 11 true negatives, one missed ETL example and one false NLP suggestion. Filtering course mentions removed the false positive. Moving events into a database still did not trigger ETL. That example does not explicitly establish transformation.

All examples are development checks. No general accuracy claim is justified. This model depends on shared wording and a small vocabulary. Suggestions may miss valid evidence or refer to someone else's work. For validation, freeze the model and use separately reviewed, consented and anonymized examples from new candidates.
