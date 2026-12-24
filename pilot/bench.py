"""Deterministic stress test of evidence for explicitly supplied JD skills."""
import random,csv,json
from src import candidate,skill_matcher
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import precision_recall_fscore_support
rng=random.Random(512)
roles="""Data analyst|SQL|Excel|Tableau|Power BI|Python|R
Data scientist|Python|R|SQL|Machine learning|Scikit-learn|Statistics
Backend engineer|Java|SQL|PostgreSQL|Docker|Git|Spring
Frontend engineer|JavaScript|React|CSS|HTML|TypeScript|Git
Cloud engineer|AWS|Azure|Kubernetes|Docker|Linux|Python
DevOps engineer|Git|Docker|Jenkins|Linux|Terraform|Kubernetes
BI analyst|Power BI|SQL|Excel|DAX|Tableau|Python
Statistician|R|Statistics|SPSS|SAS|Excel|Python
QA engineer|Java|Selenium|Python|SQL|Jira|Git
Business analyst|Excel|SQL|Jira|Power BI|Visio|Tableau
Android developer|Java|Kotlin|Git|SQL|Firebase|XML
Systems engineer|C|C++|Linux|Python|Git|Go
Web developer|Node.js|React|JavaScript|HTML|CSS|SQL
Game developer|C#|C++|Unity|Git|Blender|Python
DBA|SQL|PostgreSQL|Oracle|Azure|Linux|MySQL
Finance analyst|Excel|SQL|SAP|Power BI|Tally|Python
Marketing analyst|Excel|SEO|SQL|Tableau|Google Analytics|Python
Data engineer|Python|SQL|Spark|AWS|Azure|Kafka
ML engineer|Python|Machine learning|Scikit-learn|Docker|Git|PyTorch
.NET developer|C#|SQL|Azure|Git|JavaScript|React"""
roles=[s.split('|') for s in roles.splitlines()]
aliases={'Excel':'MS-Excel','R':'RStudio and R','Power BI':'PowerBI','PostgreSQL':'Postgres','Kubernetes':'K8s','AWS':'Amazon Web Services','Python':'Python 3.11','JavaScript':'JS','Machine learning':'ML','SQL':'Structured Query Language','C++':'C++20','React':'ReactJS','Scikit-learn':'sklearn','Statistics':'Statistical methods','Google Analytics':'GA4','Go':'Golang','Node.js':'NodeJS','C#':'C Sharp','TypeScript':'TS'}
resumes=[]; jobs=[]; pairs=[]
for i,(role,*pool) in enumerate(roles):
    for j in range(10):
        req=rng.sample(pool,4)
        jobs.append(dict(id=len(jobs),role=role,skills=req,text=role+'. Required skills: '+', '.join(req)))
    for n in range(50):
        skills=rng.sample(pool,rng.randint(2,5))
        absent=rng.choice([s for s in pool if s not in skills])
        wording=[aliases.get(s,s) if rng.random()<.45 else s for s in skills]
        gap=rng.choice(['No experience with {}.','Interested in {}.','{} training starts next month.','Have yet to learn {}.','Not familiar with {}.','Considering a course in {}.',''])
        notes=rng.choice(['Excellent communication.','R&D team.','Reactive design.','Volunteer at college.',''])
        txt=rng.choice(['B.Sc.','M.Sc.','B.Tech.','B.Com.'])+' | '+rng.choice(['Internship','Course project','Employment'])+'. '+notes+' Used '+', '.join(wording)+'. '+gap.format(absent)
        rid=len(resumes)
        resumes.append(dict(id=rid,role=role,text=txt,skills=skills))
        for jid in rng.sample(range(i*10,i*10+10),4)+[rng.choice([j for j in range(200) if j//10!=i])]:
            pairs.append((rid,jid))
for name,data in [('resumes',resumes),('jobs',jobs)]:
    with open(name+'.jsonl','w') as f:
        for row in data: print(json.dumps(row),file=f)
assert len(set(pairs))==5000
terms=sorted(set(s for j in jobs for s in j['skills']))
vector=TfidfVectorizer(analyzer='char_wb',ngram_range=(3,5))
matrix=vector.fit_transform([r['text'] for r in resumes])
similarity=(matrix@vector.transform(terms).T).toarray()
labels=[];names=['original','candidate','tfidf']
with open('predictions.csv','w') as f:
    out=csv.writer(f);out.writerow(['resume','job','skill','expected']+names)
    for rid,jid in pairs:
        r=resumes[rid];req=jobs[jid]['skills']
        results=[m.match_keywords(dict(technical_skills=req),r['text'],use_semantic=False) for m in (skill_matcher,candidate)]
        for k in req:
            scores=[1 if any(t[0]==k for t in res['matched']) else .5 if any(t[0]==k for t in res['partial']) else 0 for res in results]
            row=[int(k in r['skills'])]+scores+[float(similarity[rid,terms.index(k)])]
            labels.append(row);out.writerow([rid,jid,k]+row)
a=np.asarray(labels);truth=a[:,0].astype(bool)
indices=np.random.default_rng(29).integers(0,1000,(2000,1000))
def evaluate(i,cut):
    pred=a[:,i]>=cut
    tp,fp,fn,tn=[x.reshape(1000,20).sum(axis=1) for x in (truth&pred,~truth&pred,truth&~pred,~truth&~pred)]
    def f1(t,p,n):return 2*t/(2*t+p+n)
    low,high=np.percentile(f1(*(x[indices].sum(axis=1) for x in (tp,fp,fn))),[2.5,97.5])
    p,r,f,_=precision_recall_fscore_support(truth,pred,average='binary')
    return [names[i-1],cut,*[round(100*x,2) for x in (p,r,f,low,high,fp.sum()/(fp.sum()+tn.sum()))],*[x.sum() for x in (tp,fp,fn,tn)]]
with open('metrics.csv','w') as f:
    w=csv.writer(f);w.writerow('model threshold precision recall F1 low95 high95 FPR TP FP FN TN'.split())
    for i,cut in [(1,1),(2,1),(3,.2),(1,.5),(2,.5)]:
        row=evaluate(i,cut);w.writerow(row);print(row)
