---
layout: post
title: Stablecoins — A Compromise Between Cryptocurrency and Official Currency
title_zh: 稳定币：加密货币与法定货币之间的折中
body_language: en
date: 2025-07-11
description: A dollar token can trade for less than a dollar. What holds its price near the peg, and what does that mean for people using it to make payments?
description_zh: 一枚锚定美元的代币，为什么会卖不到一美元？从储备、赎回和交易价格的关系，看稳定币在跨境支付和去中心化金融中的用途。
tags:
  - Stablecoins
  - Fintech
categories:
  - Finance & Economics
featured: false
giscus_comments: true
related_posts: false
toc:
  sidebar: left
---

## What is a stablecoin? {#what-are-stablecoins}

In March 2023, Circle disclosed that it had been unable to withdraw $3.3 billion of the reserves backing its USDC token before Silicon Valley Bank closed. USDC traded below one dollar on exchanges that weekend. Its target price was still one dollar. What had changed was how confident buyers felt that they could get a dollar back. [Federal Reserve staff study of the episode](https://www.federalreserve.gov/econres/notes/feds-notes/primary-and-secondary-markets-for-stablecoins-20240223.html)

A **stablecoin** is a cryptoasset designed to track a reference value, often the US dollar. Some issuers hold bank deposits and short-term government debt to support the peg. Other designs use cryptoassets as collateral or rely on a mechanism that adjusts the supply of linked tokens. The dollar-backed model interests me because it combines a familiar unit of account with a new way to transfer money. [Bank for International Settlements, 2025 Annual Economic Report](https://www.bis.org/publications/aer-2025/next-generation-monetary-financial-system)

### Whose promise is it? {#the-nature-of-currency-credit-is-key}

A twenty-dollar banknote and a twenty-dollar balance in a checking account use the same unit. The banknote is a liability of the Federal Reserve. The deposit is a liability of the commercial bank. A central bank digital currency (CBDC) would also be a direct liability of the issuing central bank. [Federal Reserve discussion of the forms of money](https://www.federalreserve.gov/publications/january-2022-cbdc.htm)

### Private issuers and community tokens {#types-of-credit--issuers}

With privately issued dollar tokens such as Tether’s USDT or Circle’s USDC, the question is what the issuer holds and who can redeem a token for dollars. A community can also create a token that people value through shared interest. A meme coin such as $TRUMP has no one-dollar redemption target. Its price moves with buyers’ and sellers’ interest. [Congressional Record on the Trump meme coin](https://www.govinfo.gov/content/pkg/CREC-2025-05-21/html/CREC-2025-05-21-pt1-PgS3066.htm)

## How a reserve-backed peg works {#how-stability-is-maintained}

Suppose an issuer has 100 tokens outstanding and publishes the following reserve breakdown. The numbers are hypothetical.

```yaml
reserves_in_us_dollars:
  short_term_treasury_bills: 60
  bank_deposits: 40
```

The assets add up to 100 dollars. If customers redeem 55 tokens at once, the issuer needs access to its deposits and at least another 15 dollars in cash from the Treasury bills in time to pay. Both the value of the reserves and the speed at which the issuer can use them matter.

{% include stablecoin_redemption.liquid %}

An exchange quotes the price at which people can trade with one another. If it quotes 98 cents, a customer who can redeem directly with the issuer has a reason to buy tokens and present them for a dollar, provided the difference covers fees and the risk of delay. Those purchases can pull the market price back towards the peg. Many retail holders have to sell through an intermediary and receive the price available there. [Federal Reserve staff analysis of issuance, redemption and trading](https://www.federalreserve.gov/econres/notes/feds-notes/primary-and-secondary-markets-for-stablecoins-20240223.html)

## Where a dollar token is useful {#applications--outlook}

On a decentralised exchange, traders can use a dollar token to price a trade or supply funds to a trading pool. For a cross-border payment, consider a supplier who accepts tokens for a dollar invoice. A supplier with limited access to a dollar account may want to keep the tokens. Someone who needs local currency still has to find a buyer or exchange and pay any conversion costs. A dollar peg can reduce exposure to a falling local currency, while leaving its holder exposed to changes in the dollar’s own purchasing power. [BIS analysis of demand for stablecoins](https://www.bis.org/publications/aer-2025/next-generation-monetary-financial-system)

## What would earn wider trust? {#the-path-to-adoption}

As of July 11, 2025, the US Senate had passed the GENIUS Act, a bill to regulate payment stablecoins, and the House had yet to pass it. Internationally, the Financial Stability Board had recommended that authorities require clear disclosures and timely redemption at par for global stablecoins tied to a single fiat currency. [Congressional Record for June 17](https://www.govinfo.gov/content/pkg/CREC-2025-06-17/pdf/CREC-2025-06-17-dailydigest.pdf) · [FSB recommendations on global stablecoins](https://www.fsb.org/2023/07/high-level-recommendations-for-the-regulation-supervision-and-oversight-of-global-stablecoin-arrangements-final-report/)

In my view, the test for wider adoption comes on a difficult day. Holders should be able to tell where the reserves are, who is entitled to redeem and how quickly the issuer can pay. A record of meeting those commitments under pressure would tell me more than a chart showing weeks of trading at one dollar.
