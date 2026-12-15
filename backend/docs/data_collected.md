# Data TripSmart collects

All accounts in this class project are mock data. No real person's information is stored.

## Collected by this backend

| Data | Why | Class |
|---|---|---|
| Username, email, password (hashed by Parse) | Sign in and invitations | _User |
| Display name, time zone, last seen | Personalise the app, send reminders at the right time | _User |
| PTO days, per trip PTO cap, home airports | Find long weekends and estimate costs | _User |
| Saved searches, favorite destinations | Repeat searches, shortlists | SearchProfile, Favorite |
| Destination, dates, travelers, budget, itinerary, packing list | Plan the trip | Trip, ItineraryItem, PackingItem |
| Invited email, role | Share a trip with others | TripMember |
| Expense amount, currency, category, note | Track the budget | Expense |
| Push token, platform, notifications sent | Deliver reminders and weather alerts | PushToken, Notification |

## A real travel app would also need (NOT collected here)

| Data | Why | Safeguard needed |
|---|---|---|
| Legal name and date of birth | Flight and hotel bookings | Collect only at booking |
| Phone number | Disruption alerts, account recovery | Verify it; opt in for texts |
| Passport number, expiry, nationality | International travel and visa checks | Encrypt; delete after use |
| Known Traveler Number | TSA PreCheck on bookings | Encrypt |
| Emergency contact | Safety | Consent of the contact |
| Dietary and accessibility needs | Suitable suggestions | Optional; treat as sensitive |
| Payment details | Booking | Held by a payment provider, never stored here |
| Location during a trip | Nearby suggestions | Opt in, off by default |

A real app would also need a privacy notice, consent screens, a data retention period and a way to
download and delete an account. This project has none of these yet.
