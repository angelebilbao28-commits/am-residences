AM Residences — Complete Figma Design & UI System Prompt
Project Name: AM Residences

Tagline: “Your Home, Beautifully Found.”

Aesthetic Style: Modern luxury, warm pastel pink accent, soft cream backgrounds, clean typography, generous whitespace, rounded geometry (16px–24px cards, 999px pill buttons), and subtle drop shadows.

1. Brand Identity & Color System
Primary Accent: Soft Pastel Pink (#E8CCD0 to #B87380)

Background Canvas: Off-White / Cream (#FCFAF7) & Crisp White (#FFFFFF)

Surface Containers: Very Light Beige/Gray (#F5E6E8 borders, #F9F6F0 card fills)

Typography & Ink: Deep Charcoal/Espresso (#332E2E)

Status Badges:

Pending: Soft Pastel Yellow (#FFF3CD bg, #856404 text)

Confirmed: Soft Pastel Green (#D4EDDA bg, #155724 text)

Cancelled: Soft Pastel Red (#F8D7DA bg, #721C24 text)

Fonts: Playfair Display (Serif for titles/headings); Plus Jakarta Sans (Sans-serif for UI controls, body text, badges, and monetary values).

2. Screen-by-Screen Layout & UI Specifications
Screen 1: Landing Page (Public Unauthenticated View)
Header Bar: Glassmorphic bar with "AM Residences" logo, links (Home, Browse Catalog, Track Reservation), and a pill button: "Get Started / Log In".

Hero Banner: Split layout.

Left: Serif headline "Your Home, Beautifully Found.", tagline, short copy, and dual buttons ("Find My Match" & "Browse Properties").

Right: Large rounded hero image of a modern home with a subtle pastel pink exterior, plus a floating badge "Curated Living".

Category Selector Tabs: Interactive pill filters for House, Condo, and Land.

Featured Properties Grid (3 Columns):

House & Condo Cards: Image, Title, Address, Price in ₱, badges (Best Match, New), Beds, Baths, SqFt, and "View Details" button.

Land Category Rule: Automatically hides Beds and Baths metadata, showing only Plot Area (SqFt/Sqm), Location, and Price.

About & Value Proposition: Centered soft pink card explaining the seamless reservation and match process.

Screen 2: Full Property Catalog & Search
Header: Section title "Browse Available Properties".

Filter Bar Container: White rounded card containing:

Dropdowns for Category (House, Condo, Land), Location, and Price Range.

Search input field for keyword query.

Catalog Grid: Responsive grid applying conditional logic (Beds/Baths visible for House/Condo; strictly hidden for Land listings).

Screen 3: Customer Preference Flow (Step-by-Step Onboarding)
Top Progress Bar: Pastel pink fill indicating step progression (Step 1 of 3, Step 2 of 3, Step 3 of 3).

Step 1 — Personal & Contact Details:

Clean form fields: Full Name, Email Address, Phone Number, and Current Residential Address.

Step 2 — Search Criteria:

Inputs for Max Budget (₱), Property Type (House, Condo, Land), Minimum Beds/Baths (disabled when Land is selected), and Preferred Location (Dropdown menu + custom text entry field).

Step 3 — Interactive Style Matcher:

Stacked photo cards displaying aesthetic styles (Modern, Minimalist, Classic, Cozy).

Bottom controls: Soft Red "X" (Skip) button and Soft Pink "Heart" (Favorite) button.

Screen 4: Property Details & Agent Contact
Gallery Block: Hero photo with a 3-thumbnail carousel.

Specs Block: Title, address with pin icon, price in ₱, and key stats (Conditional: Beds/Baths hidden for Land).

Amenities Tag Cloud: Chip badges (Infinity Pool, Security, Garden, Garage).

Agent Communication Card:

Agent photo, name, title (Senior Property Specialist), and phone number.

Multi-line text area message box with a primary button: "Send Message".

Sticky Bottom CTA: Fixed pill button: "Reserve This Property".

Screen 5: Interactive Reservation & Dynamic Financial Calculator
Property Confirmation Summary: Display selected unit, property name, address, and base price (₱).

Move-In / Viewing Date Picker: Interactive calendar selector.

Customizable Financial Controls:

Down Payment Selector: Interactive button group / pill toggle allowing user selection: 10% | 15% | 20% | 25% | 30%.

Loan Term Selector: Interactive pill toggle allowing user selection: 5 | 10 | 15 | 20 | 25 Years.

Real-time Payment Computation Card (e.g., for ₱28.5M base price at 20% DP / 15-Year Term):

Base Price: ₱28,500,000

Selected Down Payment (%): ₱5,700,000 (20%)

Fixed Reservation Fee: ₱50,000 (Deducted from DP)

Down Payment Balance Due: ₱5,650,000

Remaining Balance to Finance: ₱22,800,000

Estimated Interest Rate: 6.5% fixed

Dynamic Monthly Payment Display: ≈₱198,612/month

Payment Method Selector: Dropdown (Bank Transfer, Online Payment, Cashier's Check).

Action Button: "Confirm Reservation & Pay Fee".

Screen 6: Itemized Digital Receipt & Confirmation
Success Banner: Soft green badge with checkmark and message "Reservation Successfully Submitted!".

Status Badge: Soft Yellow tag reading "Pending" with generated Reservation ID (e.g., #AM-8492).

Itemized Receipt Card:

Reservation ID & Transaction Date

Property Base Price

Reservation Fee Paid (₱50,000)

Selected Down Payment % & Portion

Total Immediate Amount Paid (₱50,000)

Total Remaining Balance

Selected Loan Term & Estimated Monthly Payment

Payment Method

Bottom Action Buttons: Secondary pill button "Contact Agent" and Primary pill button "Back to Home".