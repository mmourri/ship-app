# 08 — Booking Experience (Guided Form)

The booking page takes the customer through the shipment one section at a time ("progressive disclosure"), so later choices always rest on valid earlier data.

## Unlock sequence (US-130 – US-136)

| Step | Section | Opens when | Notes |
|---|---|---|---|
| 1 | **Sender** | Always, on load | Pre-filled from the profile, read-only, normally complete straight away |
| 2 | **Receiver** | Sender is complete | Receiver rules depend on the sender country |
| 3 | **Package** | Receiver is complete **and** the route isn't blocked | Shipment type is known, so the weight cap and description visibility are set |
| 4 | **Service** | Package is complete | Only services that fit the type and weight are listed |
| 5 | **Additional options** | Package is complete (opens together with Service) | Signature and pickup rules applied |
| 6 | **Rate card** | A service is selected | Itemised price + **Save Draft** and **Finalize** buttons |

Sections that aren't open yet look greyed out or locked.

## Rules that change the form as the customer types (US-140)

| Condition | Form reaction |
|---|---|
| Gulf country selected | Street marked required (asterisk) |
| Gulf sender + Iraq selected | Error straight away, can't continue |
| Non-Gulf → Gulf | Item description field appears, required |
| Receiver Jordan / Egypt | Signature ticked and locked, with an explanation |
| Weight > 17 kg (sender not Iraq) | Home pickup disabled, postal office selected, with an explanation |
| Weight changes | Service list refreshed |
| Any option or service changes | Rate card updates straight away |

## Validation timing (US-137 – US-139)
- **Leaving a field:** that field is checked, any error appears below it, and the section's completion is re-checked.
- **Save Draft:** basic checks only.
- **Finalize:** all rules. The page scrolls to the first error and all errors are highlighted.
- **The server has the final say.** Its errors replace the on-screen ones and appear in the form.

## Error display (US-142)
| Error type | Shown |
|---|---|
| Field | Below the field |
| Section | Top of the section |
| Form | Top of the form |
| Server / unexpected | Pop-up or toast message |

## Loading feedback (US-143)
Page load → full-page spinner · Loading a section's rules → placeholder skeleton · Price calculation → rate card loading · Submit → spinner on the button

## Layout (US-141)
- Desktop and tablet: two columns. **Left:** Sender, Receiver, Package. **Right:** Service, Options, Rate card.
- Mobile: a single column.

## Entry points
| URL pattern | Purpose |
|---|---|
| `/` | New shipment |
| `/?edit=<id>` | Edit a draft |
| `/?repeat=<id>` | New shipment pre-filled from a past one |

## Accessibility requirement
Every control must be reachable by its role or label (for example "Open assistant", the field labels). There are deliberately **no hidden test hooks**. Anything that can't be found by its accessible name counts as an **accessibility defect**.
