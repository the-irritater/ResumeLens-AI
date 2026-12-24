"""Separate manually specified diagnostic items. Do not tune against these results."""
from src import skill_matcher,candidate
import csv
cases="""1|SQL|Built a SQL view to reconcile transactions.
1|Java|Java 17 and Spring Boot.
1|C++|Deployed code using modern C++.
1|Excel|I used Excel, but never VBA.
1|Python|Not only Python but also R.
1|Power BI|Microsoft PowerBI Desktop.
1|R|Statistical work in R / RStudio.
1|Kubernetes|Managed a k8s deployment.
1|PostgreSQL|Used Postgres in production.
1|React|Developed React Native apps.
1|Python|No internships yet but built a Python CLI.
1|Excel|No experience with SAP. I use Excel daily.
1|SQL|Never used Excel, but worked with SQL.
1|Docker|Containerised services with Docker Compose.
1|C#|Contributed to a C# library.
1|JavaScript|Wrote JS for the customer portal.
1|AWS|AWS Lambda functions.
1|Machine learning|Trained ML models.
1|Scikit-learn|Used scikit learn in coursework.
1|Python|Python scripting for reports. No Python certification.
0|Excel|Recognised for excellent results.
0|Java|JavaScript intern.
0|R|R&D engineer.
0|SQL|NoSQL document stores.
0|Go|I go to meetups.
0|Python|Python is on my wishlist.
0|C|Maintained C++ code.
0|SQL|I have no hands-on experience with SQL.
0|Excel|I want to study Excel.
0|R|Power BI only.
0|AWS|We are hiring an AWS engineer.
0|Power BI|Intend to take up Power BI soon.
0|React|Worked on reactive streams.
0|Java|Worked alongside Java engineers as a recruiter.
0|Python|Without any exposure to Python.
0|Docker|I have never run Docker.
0|Git|GitHub portfolio link.
0|C#|C++ only.
0|SQL|Not trained in SQL.
0|Machine learning|Attended a talk about machine learning."""
with open('challenge.csv','w') as f:
    w=csv.writer(f);w.writerow(['expected','keyword','text','original','candidate'])
    counts=[0,0]
    for row in cases.splitlines():
        y,k,t=row.split('|')
        vals=[int(bool(m.match_keywords({'technical_skills':[k]},t,use_semantic=False)['matched'])) for m in (skill_matcher,candidate)]
        w.writerow([y,k,t]+vals)
        for i,v in enumerate(vals): counts[i]+=int(v==int(y))
    print(counts)
