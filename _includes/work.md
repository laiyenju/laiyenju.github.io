{% comment %}A work's text as one Markdown page (home.html). data-part: which part a margin note stands beside (day.js openWork).{% endcomment %}
{% if w.lang and w.lang != "en" %}{% assign parts = "問題|Yen 做了什麼|結果" | split: "|" %}{% else %}{% assign parts = "The problem|What Yen did|The result" | split: "|" %}{% endif %}

## {{ parts[0] }}
{: data-part="0"}

{{ w.problem }}

## {{ parts[1] }}
{: data-part="1"}

{{ w.did }}

## {{ parts[2] }}
{: data-part="2"}

{{ w.result }}
