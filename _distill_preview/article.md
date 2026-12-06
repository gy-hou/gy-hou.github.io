---
layout: distill
title: A Distill reading example
description: An article with a numbered citation, a footnote, and an automatically generated appendix.
permalink: /local-preview/distill/
sitemap: false
date: 2021-05-22
bibliography: 2018-12-22-distill.bib
---

<d-toc></d-toc>

## Reading the article

Gregor and colleagues introduced DRAW, a recurrent neural network for image generation.<d-cite key="gregor2015draw"></d-cite> The numbered citation gives the source for this sentence. A footnote adds a comment without interrupting the main paragraph.<d-footnote>The footnote and the reference list are both collected in the appendix.</d-footnote>

## Code & indentation

This function sums the positive values in a sequence.

<d-code language="python" block>
def positive_total(values):
    total = 0
    for value in values:
        if value > 0:
            total += value
    return total
</d-code>

## Notes and references

Hover over a number to read the citation or footnote in place. The appendix collects both entries, and the reference links to the paper.
