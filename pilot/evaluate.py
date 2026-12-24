"""Evaluate independent evidence labels locally, with no API calls."""
from src import skill_matcher,candidate
import csv,sys
from sklearn.metrics import classification_report,confusion_matrix
with open(sys.argv[1],encoding='utf-8-sig',newline='') as f:
    rows=list(csv.DictReader(f))
y=[int(r['expected']) for r in rows]
assert set(y)=={0,1},'Expected both 0 and 1 labels'
for m in (skill_matcher,candidate):
    pred=[int(bool(m.match_keywords({'technical_skills':[r['keyword']]},r['text'],use_semantic=False)['matched'])) for r in rows]
    print(m.__name__,confusion_matrix(y,pred),classification_report(y,pred,digits=3,zero_division=0))
