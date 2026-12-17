# UI/UX Design Document
## Real-Time Voice Fraud Firewall - Modern, Understandable Security Interface

**Design status:** Pre-Final UI/UX direction  
**Product:** Real-Time Voice Fraud Firewall - Context-Aware Impersonation & Transaction-Risk Prevention  
**Primary requirement:** Modern, easy to understand, security-focused UI with full Light/Dark mode support.

---

# 1. Design Objective

The product UI must communicate a complex ML/cybersecurity system to two audiences at the same time:

1. **A normal user or SIH judge** who should understand the situation within a few seconds.
2. **A technical reviewer / security analyst** who may want to inspect model signals, confidence, latency, and audit evidence.

The interface therefore follows a two-layer information model:

**Simple by default -> technical on demand.**

The primary dashboard should answer, in order:

> **What is happening? -> Why is it risky? -> What is the caller asking for? -> What could happen? -> What action is recommended?**

The UI should not feel like a generic analytics dashboard or a cyberpunk command center. It should feel like a polished **security product with financial-fraud awareness**.

---

# 2. Core Design Principles

## 2.1 Risk First

The most important information is the current fraud risk.

The user should immediately see:

**93 / 100 - CRITICAL**

and not have to interpret several small charts before understanding the situation.

## 2.2 Explain Before Expose

Never show only a number.

Instead of:

> Risk = 93

show:

> **93 / 100 - CRITICAL**  
> AI voice indicators + OTP request + authority impersonation + urgent transfer request + unverified caller.

Technical signal details remain available through a secondary view.

## 2.3 One Visual Hierarchy

Light and dark mode must use the same layout, spacing, component structure, and interaction model. Only the visual tokens change.

## 2.4 Controlled Color

Color is reserved mainly for security meaning:

- Green: safe / protected
- Amber: caution / warning
- Red: suspicious / critical action
- Blue/cyan: primary system accent
- Neutral gray: supporting information

Do not turn every card into a bright colored panel.

## 2.5 Minimal Cognitive Load

Avoid dense SOC screens filled with:

- tiny metrics
- unnecessary charts
- excessive technical jargon
- constant animations
- decorative neon effects

## 2.6 Technical Depth on Demand

Advanced details should be one click away:

**View technical details**

This can reveal:

- AASIST result
- replay/injection score
- ASR confidence
- MuRIL intent
- fusion inputs
- model latency
- signal availability
- degraded mode state
- audit-chain verification

---

# 3. Visual Direction

## 3.1 Product Personality

The visual language should feel:

**Modern + trustworthy + calm + intelligent + security-focused**

The design should combine:

- clean banking-product spacing
- modern security dashboard patterns
- strong typographic hierarchy
- subtle data visualization
- restrained use of motion
- clear action states

## 3.2 Reference Style

Use the visual philosophy of modern SOC/fraud dashboards, but simplify the information density.

The design target is:

> **Premium product UI x security monitoring x fraud prevention**

It should not imitate a terminal, hacker aesthetic, or an enterprise system from the early 2010s.

---

# 4. Information Architecture

Primary navigation:

```text
VOXGUARD / VOICE FRAUD FIREWALL
|
+-- Overview
+-- Live Call
+-- Incidents
+-- Audit
+-- Analytics
+-- Settings
```

For the SIH MVP, the highest-priority screens are:

1. Overview
2. Live Call
3. Incident / Risk Details
4. Audit Integrity
5. Settings / Theme

Analytics can be lighter in the first demo.

---

# 5. Main Dashboard

## 5.1 Layout

```text
+-------------------------------------------------------------------+
| Brand / Product                     System Status     Light/Dark  |
+-------------+-----------------------------------------------------+
|             |                                                     |
| Overview    | LIVE CALL                                            |
|             |                                                     |
| Live Call   | Caller: Unknown           Context: SIMULATED       |
|             |                                                     |
| Incidents   |              FRAUD RISK                             |
|             |                   93                                |
| Audit       |                 CRITICAL                             |
|             |                                                     |
| Analytics   | High-risk interaction detected                      |
|             |                                                     |
| Settings    +----------------------+----------------------------+
|             | VOICE & ATTACK        | CONVERSATION             |
|             | SIGNALS               |                          |
|             |                      | "Transfer 25 lakh     |
|             | AI Voice Risk   86    | immediately..."         |
|             | Replay/Inject   68    |                          |
|             | Social Eng.     91    | [OTP request]           |
|             | Context        78     | [Authority claim]      |
|             |                      | [Urgency detected]      |
|             +----------------------+----------------------------+
|             | TRANSACTION PROTECTION                             |
|             |                                                      |
|             | Amount: Rs 25,00,000                 PAUSED          |
|             | Recommendation: BLOCK RECOMMENDED                    |
|             |                                                      |
|             | [ VERIFY CALLER ]     [ REVIEW DETAILS ]             |
+-------------+-----------------------------------------------------+
```

## 5.2 Above-the-Fold Priority

The first viewport should contain:

- live status
- caller status
- risk score
- risk state
- key reason
- four high-level signals
- live conversation snippet
- transaction state
- recommended action

Everything else is secondary.

---

# 6. Risk Score Component

The risk score is the visual centerpiece.

## Default component

```text
                    FRAUD RISK
                       93
                     / 100
                    CRITICAL

             High-risk interaction detected
```

The score should use a large numeric type size.

### States

| Risk State | UI Meaning | User Understanding |
|---|---|---|
| SAFE | Protected / low concern | Continue |
| CAUTION | Something unusual | Stay alert |
| SUSPICIOUS | Meaningful risk | Verify |
| CRITICAL | Strong combined evidence | Pause sensitive action |

The PRD's numeric bands remain validation-dependent; the UI must be able to change threshold labels without redesigning the component.

---

# 7. Signal Cards

The four product signals should be represented consistently.

```text
+-----------------------------+
| AI VOICE RISK               |
|                             |
| 86                          |
| HIGH                        |
| Synthetic indicators        |
+-----------------------------+

+-----------------------------+
| REPLAY / INJECTION          |
|                             |
| 68                          |
| ELEVATED                    |
| Stream anomaly detected     |
+-----------------------------+

+-----------------------------+
| SOCIAL ENGINEERING          |
|                             |
| 91                          |
| HIGH                        |
| OTP + authority + urgency   |
+-----------------------------+

+-----------------------------+
| CONTEXT RISK                |
|                             |
| 78                          |
| HIGH                        |
| Unverified + high value     |
+-----------------------------+
```

Use plain-language labels in the default view.

Technical field names such as `VoiceSyntheticRisk` should appear only in technical details.

---

# 8. Conversation Panel

This is one of the most important differentiators of the product.

The UI should not only show a transcript. It should visually connect transcript content to detected risk events.

Example:

```text
LIVE CONVERSATION

Caller
"This is the finance department. We have an
urgent transaction that needs to be completed."

System event
AUTHORITY IMPERSONATION      HIGH

Caller
"Transfer Rs 25 lakh immediately."

System event
FINANCIAL TRANSFER           HIGH

Caller
"Send me the OTP once you receive it."

System event
OTP / CREDENTIAL REQUEST     CRITICAL
```

Detected concepts should use compact event chips:

`OTP REQUEST` `AUTHORITY` `TRANSFER` `URGENCY`

The user should understand the security significance without reading raw model output.

---

# 9. Transaction Protection Panel

This is the "so what?" section of the dashboard.

Example:

```text
TRANSACTION PROTECTION

Amount
Rs 25,00,000

Status
PAUSED

Recommendation
BLOCK RECOMMENDED

Reason
Multiple high-risk signals detected.

[ VERIFY CALLER ]   [ REVIEW DETAILS ]
```

For the MVP, use simulated transaction data and clearly display:

**SIMULATED CONTEXT**

and/or:

**SIMULATED TRANSACTION**

This follows the PRD requirement that mock banking context must not be presented as a real bank integration.

---

# 10. Independent Verification UX

When the system enters `VERIFY` or `BLOCK_RECOMMENDED`, the interface should guide the user through a safe action.

Recommended flow:

```text
CRITICAL RISK
     |
     v
TRANSACTION PAUSED
     |
     v
Why?
- AI voice evidence
- OTP request
- Authority impersonation
- High-value transfer
     |
     v
VERIFY CALLER INDEPENDENTLY
     |
     +--> Verified
     |       |
     |       v
     |   Authorization Gate
     |       |
     |       v
     |   Proceed
     |
     +--> Not Verified
             |
             v
         Keep Paused
```

The most important action should be:

**VERIFY CALLER**

not a visually dominant "Override" button.

Any override should be intentionally secondary and clearly attributable.

---

# 11. Audit Screen

The blockchain/security component should be visible but easy to understand.

Instead of leading with blockchain terminology, lead with integrity:

```text
AUDIT INTEGRITY

✓ VERIFIED

27 events
Chain valid
Last hash: 7f3a...91c2

Every security event is linked to the
previous event using SHA-256.
```

Secondary technical section:

```text
HASH CHAIN

EVT-016 -> EVT-017 -> EVT-018 -> EVT-019
    |          |          |          |
   hash      hash       hash       hash

[ VERIFY CHAIN ]
[ RUN TAMPER TEST ]
```

When tampering is simulated:

```text
X AUDIT INTEGRITY FAILED

Tampered event: EVT-018
Chain break detected

[ RESTORE DEMO DATA ]
```

The UI should describe the MVP accurately as a **tamper-evident local hash-chained ledger**, while the production architecture may connect the same adapter to a permissioned blockchain.

---

# 12. Light Mode

## Visual Character

Light mode should feel:

- clean
- professional
- airy
- banking-friendly
- easy to scan

### Suggested tokens

```text
Background      #F5F7FA
Surface         #FFFFFF
Surface Alt     #EEF2F7
Primary Text    #111827
Secondary Text  #64748B
Border          #E2E8F0
Accent          #2563EB
Success         #16A34A
Warning         #D97706
Critical        #DC2626
```

Avoid pure white everywhere. Use layered surfaces to create hierarchy.

---

# 13. Dark Mode

Dark mode should be the preferred SIH demo theme because it visually supports the "live security monitoring" context.

### Suggested tokens

```text
Background      #0B1020
Surface         #111827
Surface Alt     #172033
Primary Text    #F8FAFC
Secondary Text  #94A3B8
Border          #243044
Accent          #4F8CFF
Success         #22C55E
Warning         #F59E0B
Critical        #EF4444
```

Use subtle blue/cyan accents rather than a full neon cyberpunk palette.

---

# 14. Theme System

The theme switch must be available globally.

Example:

```text
[ SUN ] [ MOON ]
```

Theme rules:

- same spacing
- same card hierarchy
- same component dimensions
- same interaction behavior
- same risk semantics
- only tokens change

Avoid hard-coding individual component colors. Use semantic design tokens.

Example:

```text
--color-bg
--color-surface
--color-text-primary
--color-text-secondary
--color-border
--color-accent
--color-success
--color-warning
--color-critical
```

This makes future theming simple.

---

# 15. Typography

Recommended style:

**Primary font:** Inter

Use a clear type scale:

```text
Page title       28-32 px
Section title    18-20 px
Metric           48-64 px
Card value       24-32 px
Body             14-16 px
Supporting       12-13 px
```

Do not use tiny text for important information.

Risk states should always be readable at a glance.

---

# 16. Component System

Required reusable components:

```text
AppShell
Sidebar
Topbar
ThemeToggle
SystemStatus
RiskScore
RiskBadge
SignalCard
ConversationPanel
EventChip
RiskTimeline
ContextCard
TransactionCard
ActionBanner
VerificationModal
TechnicalDetailsDrawer
AuditIntegrityCard
AuditChainViewer
Toast
LoadingState
ErrorState
DegradedState
```

Every component should support Light and Dark themes.

---

# 17. Loading and Processing States

The system is real-time, so avoid long blank states.

Example:

```text
ANALYZING CALL...

Listening for speech
██████████░░

Voice analysis       Processing
Replay analysis      Processing
Conversation AI      Waiting for speech
Context              Ready
```

Use skeleton loaders for panels where appropriate.

Avoid excessive spinners.

---

# 18. Degraded Mode UX

This is a security-critical part of the interface.

If one component fails:

```text
! PROTECTION DEGRADED

Voice analysis unavailable.
Remaining protection layers are active.

Risk confidence reduced.

[ VIEW DETAILS ]
```

If several critical components fail:

```text
! RISK CONFIDENCE LOW

Independent verification is required
before sensitive actions proceed.
```

Full failure:

```text
X PROTECTION UNAVAILABLE

Automated risk analysis is currently unavailable.

Sensitive actions remain paused.

[ RETRY ]
[ VERIFY MANUALLY ]
```

Never show `SAFE` when the detector failed.

---

# 19. Responsive Design

## Desktop - Primary

Recommended minimum target:

**1440 x 900**

Use:

- fixed left navigation
- flexible central content
- 12-column grid
- large risk card
- two-column evidence area
- full transaction/action area

## Laptop

Support:

**1280 x 720**

Reduce:

- card padding
- chart height
- secondary metadata

Do not reduce important text below readable sizes.

## Mobile

The MVP may provide a simplified mobile view.

Order:

1. Risk
2. State
3. Key reasons
4. Transaction
5. Conversation
6. Signals
7. Technical details

---

# 20. Motion Design

Use motion to communicate state changes, not decoration.

Recommended:

- subtle risk-score transition
- smooth timeline updates
- slide-in event chips
- modal transitions
- theme transition
- button feedback

Avoid:

- constant glowing effects
- excessive particle animations
- spinning dashboards
- animated backgrounds

Critical alerts can use a very subtle pulse, but the interface should remain calm.

---

# 21. Accessibility

Minimum requirements:

- strong text/background contrast
- keyboard navigation
- visible focus states
- readable text sizes
- do not rely on color alone
- status icons + labels
- buttons have clear names
- critical actions require intentional interaction

Example:

Do not display only a red color.

Use:

**CRITICAL - BLOCK RECOMMENDED**

---

# 22. User Flow

## 22.1 Normal Call

```text
Open dashboard
    |
    v
Call starts
    |
    v
Risk remains low
    |
    v
Green / SAFE
    |
    v
Continue monitoring
```

## 22.2 Suspicious Call

```text
Call starts
    |
    v
Synthetic / replay evidence appears
    |
    v
Risk rises
    |
    v
Conversation contains sensitive request
    |
    v
Context shows high-value action
    |
    v
CRITICAL
    |
    v
Transaction PAUSED
    |
    v
VERIFY CALLER
    |
    v
Authorization gate
```

---

# 23. SIH Demo Mode

The demo should be optimized for storytelling.

### Scene 1 - Genuine

Show:

```text
LIVE CALL
Risk: 08 / 100
SAFE

Known caller
Normal conversation
No sensitive request

Transaction: normal
```

### Scene 2 - AI Impersonation

As the scripted call progresses, visually reveal:

```text
Risk 18
     |
Risk 42
     |
Risk 67
     |
Risk 93
```

Alongside:

```text
AI VOICE
       detected

AUTHORITY CLAIM
       detected

TRANSFER REQUEST
       detected

OTP REQUEST
       detected

URGENCY
       detected
```

Then:

```text
CRITICAL

TRANSACTION PAUSED

BLOCK RECOMMENDED
```

This progression is much more impressive than opening directly on a static 93/100 screen.

---

# 24. Technical Details Drawer

The default UI stays simple.

A `Technical Details` drawer can expose:

```text
VOICE MODEL
AASIST
Score: 0.86
Confidence: 0.94
Latency: 112 ms

REPLAY / INJECTION
Replay score: 0.68
Stream integrity: 0.51
Latency: 63 ms

ASR
faster-whisper
Language: hi-en
Confidence: 0.87
Latency: 382 ms

INTENT
MuRIL
FINANCIAL_TRANSFER
OTP_CREDENTIAL_REQUEST
AUTHORITY_IMPERSONATION
URGENCY_PRESSURE

RISK FUSION
Calibration: enabled
Smoothed risk: 93
Availability: all layers
```

This keeps the main screen judge-friendly while still demonstrating technical depth.

---

# 25. Recommended Frontend Stack

The UI/UX design is intended to map cleanly to:

```text
Frontend
- React
- TypeScript
- Vite
- Tailwind CSS

UI / Components
- Reusable component library
- CSS variables for theme tokens
- Responsive 12-column layout

Charts / Visualization
- Lightweight chart library or SVG
- Risk timeline
- signal history

State
- React state / Context or lightweight store

Realtime
- WebSocket
- HTTP chunk fallback

Icons
- Lucide-style icon system

Backend integration
- REST endpoints from PRD
- WebSocket event stream
```

The design should remain framework-agnostic enough that the team can adjust implementation without changing the product UX.

---

# 26. Recommended Frontend Folder Structure

```text
frontend/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── routes.tsx
│   │   └── providers.tsx
│   │
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── Topbar.tsx
│   │   │
│   │   ├── risk/
│   │   │   ├── RiskScore.tsx
│   │   │   ├── RiskBadge.tsx
│   │   │   ├── SignalCard.tsx
│   │   │   └── RiskTimeline.tsx
│   │   │
│   │   ├── conversation/
│   │   │   ├── ConversationPanel.tsx
│   │   │   └── EventChip.tsx
│   │   │
│   │   ├── transaction/
│   │   │   ├── TransactionCard.tsx
│   │   │   ├── ActionBanner.tsx
│   │   │   └── VerificationModal.tsx
│   │   │
│   │   ├── audit/
│   │   │   ├── AuditIntegrityCard.tsx
│   │   │   └── AuditChainViewer.tsx
│   │   │
│   │   └── system/
│   │       ├── LoadingState.tsx
│   │       ├── DegradedState.tsx
│   │       └── ErrorState.tsx
│   │
│   ├── pages/
│   │   ├── Overview.tsx
│   │   ├── LiveCall.tsx
│   │   ├── Incidents.tsx
│   │   ├── Audit.tsx
│   │   ├── Analytics.tsx
│   │   └── Settings.tsx
│   │
│   ├── services/
│   │   ├── api.ts
│   │   └── websocket.ts
│   │
│   ├── store/
│   │   └── riskStore.ts
│   │
│   ├── theme/
│   │   ├── tokens.css
│   │   └── theme.ts
│   │
│   └── types/
│       └── risk.ts
│
├── public/
└── package.json
```

---

# 27. Design Tokens

The implementation should centralize visual decisions.

```text
Spacing
4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48

Radius
8 / 12 / 16

Shadow
subtle only

Border
1 px

Motion
150-250 ms for normal transitions

Grid
12 columns desktop
8 columns tablet
4 columns mobile
```

Risk semantics:

```text
SAFE       -> green
CAUTION    -> amber
SUSPICIOUS -> orange/red
CRITICAL   -> red
```

The exact visual shade can change between themes, but semantic meaning must remain consistent.

---

# 28. What Not to Build

Do not turn the MVP UI into:

```text
x 20 graphs
x crypto-style neon effects
x giant animated background
x terminal-only interface
x wall of model metrics
x unexplained 0-100 numbers
x fake telecom integrations
x fake banking integrations
x "AI says fraud" without reasons
```

The strongest UX is a **clear chain of evidence**.

---

# 29. Final Design Standard

The finished UI should let a first-time viewer understand the product in approximately one glance:

> **A suspicious call is happening.  
> The voice looks synthetic.  
> The caller is asking for an OTP and a high-value transfer.  
> The transaction has been paused.  
> The system recommends verification.**

The second level of interaction should reveal:

> **Exactly which models and signals produced that assessment.**

The third level should provide:

> **Audit integrity, technical diagnostics, timestamps, confidence, latency, and system state.**

That hierarchy is the core UX philosophy for the Real-Time Voice Fraud Firewall.

---

# 30. Final UI/UX Direction

**Recommended visual identity:**

> **Minimal modern security dashboard with a strong central risk state, clear conversation evidence, transaction protection, restrained analytics, and seamless Light/Dark mode.**

The UI should make the project's technical complexity feel **simple**, not make the interface itself technically complex.

The product should look like something a security team could actually use - not like a hackathon prototype full of effects.

