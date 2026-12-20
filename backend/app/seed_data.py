"""Realistic seed catalog: 18 legacy manufacturing records (setup sheets, scanned
travelers, and handwritten shift logs), 6 engineering part masters, and 9 live
shop-floor production orders wired to Revision Guard.
"""

from __future__ import annotations

PARTS_SEED = [
    {
        "part_number": "402-B",
        "part_name": "Titanium Hydraulic Actuator Block",
        "material": "Ti-6Al-4V Grade 5 Titanium",
        "current_revision": "B",
        "last_ecn": "ECN-2025-1184",
        "revision_notes": "Rev B optimized deep-pocket trochoidal path and tightened main spool bore to ±0.0005 in.",
        "owner_engineer": "Elena Rostova, PE",
    },
    {
        "part_number": "718-A",
        "part_name": "High-Pressure Fuel Manifold",
        "material": "Inconel 718 (AMS 5662)",
        "current_revision": "C",
        "last_ecn": "ECN-2026-0219",
        "revision_notes": "Rev C added 0.030 x 45 deg cross-port deburr chamfer (OP25) and switched to CBN finish boring.",
        "owner_engineer": "David Chen, Mfg Eng",
    },
    {
        "part_number": "IMP-8840",
        "part_name": "5-Axis Cryogenic Impeller",
        "material": "17-4PH Stainless Steel (H900)",
        "current_revision": "B",
        "last_ecn": "ECN-2025-0940",
        "revision_notes": "Rev B adjusted splitter blade leading-edge blend radius to 0.015 in min.",
        "owner_engineer": "Priya Nair, Aero Eng",
    },
    {
        "part_number": "SFT-2190",
        "part_name": "Precision Servo Spindle Shaft",
        "material": "4140 Pre-Hardened Steel (28-32 HRC)",
        "current_revision": "D",
        "last_ecn": "ECN-2026-0305",
        "revision_notes": "Rev D tightened rear bearing journal cylindricity to 0.0002 in TIR and mandated steady rest.",
        "owner_engineer": "Elena Rostova, PE",
    },
    {
        "part_number": "HSG-5520",
        "part_name": "Avionics Gimbal Housing",
        "material": "7075-T651 Aluminum Plate",
        "current_revision": "B",
        "last_ecn": "ECN-2025-1012",
        "revision_notes": "Rev B added datum-B dowel ream and thin-wall rib relief pass.",
        "owner_engineer": "David Chen, Mfg Eng",
    },
    {
        "part_number": "VLV-309",
        "part_name": "Subsea Check Valve Body",
        "material": "Duplex 2205 Stainless Steel",
        "current_revision": "A",
        "last_ecn": "ECN-2025-0410",
        "revision_notes": "Initial production release for 1/2-14 NPT seat & deep cross-drilled gallery.",
        "owner_engineer": "Priya Nair, Aero Eng",
    },
]


SAMPLE_DOCUMENTS = [
    # --- PART 402-B (Titanium Hydraulic Actuator Block) ---
    {
        "doc_code": "SS-402B-01",
        "filename": "SS-402B-01_SetupSheet_RevA.txt",
        "title": "CNC Setup Sheet — Part #402-B Rev A (Initial Ti-6Al-4V Trial)",
        "doc_type": "setup_sheet",
        "source_format": "scanned_pdf_ocr",
        "raw_text": """ACME PRECISION AEROSPACE — LEGACY CNC SETUP SHEET (SCANNED ARCHIVE)
Document ID: SS-402B-01
Part Number: 402-B
Revision: A
Part Name: Titanium Hydraulic Actuator Block
Material: Ti-6Al-4V Grade 5 Titanium
Machine: Haas UMC-750 (Cell 02)
Operation: OP20 Main Pocket & Spool Bore
Author: R. Kowalski (1st Shift)
Date: 2024-08-14
Planned Cycle Time: 48.0 min
Actual Run Time: 54.0 min
Setup Time: 75 min

FIXTURING & DATUM:
Kurt D688 vise on 5-axis trunnion, soft aluminum jaws bored 0.250" deep.
G54 X0 Y0 center of boss, Z0 top face of raw billet.

TOOLING & FEEDS / SPEEDS:
- T01 | 3/4" 4-Flute TiAlN Carbide End Mill | Rough Main Pocket | 210 SFM | 1070 RPM | 11.5 IPM | 0.0027 IPT | DOC 0.125" | Flood Coolant 300 PSI
- T04 | 1/2" 4-Flute Carbide End Mill | Finish Pocket & Bore | 220 SFM | 1680 RPM | 13.4 IPM | 0.0020 IPT | DOC 0.040" | Flood Coolant 300 PSI
- T09 | 0.250" Carbide Spot & Drill | Mounting Holes | 110 SFM | 1680 RPM | 4.2 IPM | 0.0012 IPT | Peck 0.080" | Flood Coolant

SHOP NOTES:
Mild harmonic chatter observed at 220 SFM on T04 when finishing 1.85" deep pocket wall.
Tool life on T04 averaged only 12-14 parts before edge chipping caused +0.0008" bore taper.
Recommend switching to 5-flute variable-helix AlTiN end mill and lower SFM for Rev B.
""",
    },
    {
        "doc_code": "SS-402B-02",
        "filename": "SS-402B-02_SetupSheet_RevB.txt",
        "title": "CNC Setup Sheet — Part #402-B Rev B (Production Ti-6Al-4V Proven)",
        "doc_type": "setup_sheet",
        "source_format": "scanned_pdf_ocr",
        "raw_text": """ACME PRECISION AEROSPACE — PRODUCTION CNC SETUP SHEET
Document ID: SS-402B-02
Part Number: 402-B
Revision: B
Part Name: Titanium Hydraulic Actuator Block
Material: Ti-6Al-4V Grade 5 Titanium
Machine: Haas UMC-750 (Cell 02)
Operation: OP20 Main Pocket & Spool Bore (Production Proven)
Author: Elena Rostova / Marcus Vega (1st Shift)
Date: 2025-11-04
Planned Cycle Time: 38.0 min
Actual Run Time: 39.5 min
Setup Time: 55 min

FIXTURING & DATUM:
Lang Makro-Grip 5-axis self-centering vise, 5mm dovetail grip, torque 65 ft-lbs.
G54 probed on Datum-A face and Datum-B pilot bore (Renishaw OMP40-2).

TOOLING & FEEDS / SPEEDS:
- T01 | 5/8" 5-Flute Variable-Helix AlTiN Carbide End Mill (Harvey/Helical) | HEM Trochoidal Rough Pocket | 185 SFM | 1130 RPM | 17.0 IPM | 0.0030 IPT | DOC 0.650" / RDOC 0.050" | 1000 PSI TSC High-Pressure Coolant
- T04 | 1/2" 5-Flute Variable-Pitch AlTiN Carbide End Mill (Shrink-Fit Holder) | Finish Pocket Walls & Spool Bore | 165 SFM | 1260 RPM | 15.8 IPM | 0.0025 IPT | DOC 0.025" | 1000 PSI TSC Coolant
- T07 | 1.1250" Micro-Adjustable Precision Boring Head (CCMT21.51 TiAlN) | Final Spool Bore ±0.0005" | 150 SFM | 510 RPM | 2.6 IPM | 0.0050 IPR | DOC 0.008" | 1000 PSI TSC Coolant
- T11 | 3/8" 4-Flute Carbide Chamfer Mill | Deburr & Port Chamfers | 200 SFM | 2040 RPM | 16.3 IPM | 0.0020 IPT | DOC 0.030" | Flood Coolant

VERIFIED BEST PRACTICES:
165 SFM / 1260 RPM / 15.8 IPM (0.0025 IPT) on T04 with shrink-fit holder completely eliminated wall chatter and achieved 16 Ra surface finish.
Mandatory 1000 PSI Through-Spindle Coolant (TSC) at 8-9% concentration to prevent titanium work hardening and chip re-welding.
Tool life on T04 validated at 30-32 parts per edge; change T04 proactively at 28 parts.
""",
    },
    {
        "doc_code": "TRV-402B-01",
        "filename": "TRV-402B-01_Traveler_LotL260884.txt",
        "title": "Scanned Shop Traveler — Part #402-B Rev B (Lot L26-0884, 18 pcs)",
        "doc_type": "traveler",
        "source_format": "scanned_traveler_ocr",
        "raw_text": """SHOP FLOOR ROUTER / TRAVELER — SCANNED OCR CAPTURE
Document ID: TRV-402B-01
Work Order: WO-2026-3890
Lot Number: L26-0884
Part Number: 402-B
Revision: B
Material: Ti-6Al-4V Grade 5 Titanium (Heat #TI-99412)
Machine: Haas UMC-750 (Cell 02)
Operation: OP10 / OP20 / OP30 Complete
Author: QA Inspector T. Brooks
Date: 2026-01-22
Planned Cycle Time: 38.0 min
Actual Run Time: 41.5 min
Setup Time: 60 min
Good Qty: 18
Scrap Qty: 0

ROUTING SIGN-OFF:
- OP10 Saw & Prep Dovetail: 8.5 min/pc actual (Planned 8.0 min) — Operator: J. Morales — PASS
- OP20 Main Pocket & Spool Bore (ref SS-402B-02): 41.5 min/pc actual (Planned 38.0 min; +3.5 min due to in-process probe check every 3rd part) — Operator: M. Vega — PASS
- OP30 CMM Final Inspection: All 18 pcs passed spool bore 1.1250" ±0.0005" (Cpk 1.72) and surface finish 14-17 Ra.

TRAVELER ANNOTATIONS (HANDWRITTEN MARGIN NOTE):
"Ran T04 at 165 SFM / 15.8 IPM per SS-402B-02. Zero chatter. Added 2-min mid-cycle chip flush pause on deep gallery."
""",
    },
    {
        "doc_code": "LOG-402B-01",
        "filename": "LOG-402B-01_ShiftLog_2ndShift.txt",
        "title": "Handwritten 2nd Shift Log — Part #402-B Ti-6Al-4V Tool Life & Taper Fix",
        "doc_type": "shift_log",
        "source_format": "handwritten_ocr",
        "raw_text": """HANDWRITTEN SHIFT TURNOVER LOG (OCR TRANSCRIPT)
Document ID: LOG-402B-01
Part Number: 402-B
Revision: B
Material: Ti-6Al-4V Grade 5 Titanium
Machine: Haas UMC-750 (Cell 02)
Operation: OP20 Spool Bore Finish
Author: Marcus Vega (2nd Shift Lead)
Date: 2026-02-08
Actual Run Time: 40.0 min

SHIFT HANDOVER NOTES:
Started lot L26-0912 on Cell 02. First piece came off warm with 0.0004" taper near bottom of pocket because night crew accidentally bumped speed override to 125% (206 SFM).
Dropped spindle override back to 100% (165 SFM, 1260 RPM, 15.8 IPM) and verified shrink-fit T04 runout < 0.0002" TIR.
Taper disappeared immediately — next 11 parts held within ±0.00015" on the 1.1250" bore!
Also note: DO NOT use ER32 collet chuck on T04 for titanium 402-B; stick strictly to the Haimer shrink-fit holder listed on SS-402B-02.
Tool T04 lasted 31 parts cleanly before wear offset hit +0.0006".
""",
    },

    # --- PART 718-A (High-Pressure Fuel Manifold — Inconel 718) ---
    {
        "doc_code": "SS-718A-01",
        "filename": "SS-718A-01_SetupSheet_RevB.txt",
        "title": "CNC Setup Sheet — Part #718-A Rev B (Superseded Inconel 718)",
        "doc_type": "setup_sheet",
        "source_format": "scanned_pdf_ocr",
        "raw_text": """ACME PRECISION AEROSPACE — LEGACY CNC SETUP SHEET
Document ID: SS-718A-01
Part Number: 718-A
Revision: B
Part Name: High-Pressure Fuel Manifold
Material: Inconel 718 (AMS 5662)
Machine: Okuma Genos M560-V (Cell 04)
Operation: OP20 Port Milling & Main Bore
Author: D. Chen (1st Shift)
Date: 2025-05-19
Planned Cycle Time: 58.0 min
Actual Run Time: 64.0 min
Setup Time: 90 min

TOOLING & FEEDS / SPEEDS:
- T02 | 1/2" 6-Flute AlCrN Carbide End Mill | Rough Port Faces | 85 SFM | 650 RPM | 7.8 IPM | 0.0020 IPT | DOC 0.045" | Flood Coolant 9% Brix
- T05 | 0.750" Indexable Carbide Boring Bar (CNMG322-MR) | Finish Main Port | 110 SFM | 560 RPM | 3.4 IPM | 0.0060 IPR | DOC 0.015" | High-Pressure Flood
- T08 | 0.3125" Solid Carbide Coolant-Thru Drill | Cross-Port Galleries | 55 SFM | 670 RPM | 2.0 IPM | 0.0030 IPR | Peck 0.050" | 1000 PSI TSC

NOTES:
Carbide roughing on Inconel 718 experienced rapid notch wear after 6 pieces. Heavy exit burrs inside cross-port intersections required 18 minutes of manual hand deburring per manifold. Superseded by Rev C (ECN-2026-0219).
""",
    },
    {
        "doc_code": "SS-718A-02",
        "filename": "SS-718A-02_SetupSheet_RevC.txt",
        "title": "CNC Setup Sheet — Part #718-A Rev C (Ceramic Rough + CBN Finish + OP25 Chamfer)",
        "doc_type": "setup_sheet",
        "source_format": "scanned_pdf_ocr",
        "raw_text": """ACME PRECISION AEROSPACE — PRODUCTION CNC SETUP SHEET
Document ID: SS-718A-02
Part Number: 718-A
Revision: C
Part Name: High-Pressure Fuel Manifold
Material: Inconel 718 (AMS 5662, 42 HRC aged)
Machine: Okuma Genos M560-V (Cell 04)
Operation: OP20/OP25 Port Milling, CBN Bore & In-Machine Cross-Port Chamfer
Author: David Chen (Mfg Eng)
Date: 2026-02-14
Planned Cycle Time: 49.0 min
Actual Run Time: 51.0 min
Setup Time: 70 min

REVISION C CHANGES (ECN-2026-0219):
Added OP25 automated lollipop chamfer pass (T14) to eliminate internal cross-port burrs.
Upgraded roughing to SiAlON whisker-reinforced ceramic end mill and finishing to solid CBN boring insert.

TOOLING & FEEDS / SPEEDS:
- T02 | 1/2" 4-Flute SiAlON Ceramic End Mill (Greenleaf) | Rough Port Faces | 720 SFM | 5500 RPM | 33.0 IPM | 0.0015 IPT | DOC 0.030" | Dry Air Blast Only (NO FLOOD!)
- T05 | 0.750" Anti-Vibration Boring Bar w/ CBN Insert (CCGW09T304) | Finish Main Port ±0.0004" | 480 SFM | 2445 RPM | 7.3 IPM | 0.0030 IPR | DOC 0.008" | Flood Coolant 9.5% Brix
- T08 | 0.3125" Solid Carbide Coolant-Thru Drill (TiSiN) | Cross-Port Galleries | 60 SFM | 735 RPM | 2.2 IPM | 0.0030 IPR | Peck 0.045" | 1000 PSI TSC
- T14 | 0.250" 6-Flute Carbide Lollipop Undercut Cutter | OP25 Internal Port Deburr 0.030x45° | 95 SFM | 1450 RPM | 8.7 IPM | 0.0010 IPT | DOC 0.015" | Flood Coolant

CRITICAL SAFETY WARNING:
T02 ceramic end mill MUST run DRY with compressed air blast only — flood coolant will thermally shock and shatter the ceramic flutes!
""",
    },
    {
        "doc_code": "TRV-718A-01",
        "filename": "TRV-718A-01_Traveler_RevB.txt",
        "title": "Scanned Shop Traveler — Part #718-A Rev B (Lot L25-7741, 10 pcs)",
        "doc_type": "traveler",
        "source_format": "scanned_traveler_ocr",
        "raw_text": """SHOP FLOOR ROUTER / TRAVELER — SCANNED OCR CAPTURE
Document ID: TRV-718A-01
Work Order: WO-2025-8821
Lot Number: L25-7741
Part Number: 718-A
Revision: B
Material: Inconel 718 (AMS 5662)
Machine: Okuma Genos M560-V (Cell 04)
Operation: OP20 Port Milling & Main Bore
Author: K. Patel (QA)
Date: 2025-09-12
Planned Cycle Time: 58.0 min
Actual Run Time: 64.5 min
Setup Time: 95 min
Good Qty: 9
Scrap Qty: 1

NOTES:
1 piece scrapped on bore #3 due to T05 carbide insert fracture at part #7. Manual cross-port deburring added 19 min offline per part. Triggered ECN-2026-0219 to move to Rev C setup sheet SS-718A-02.
""",
    },
    {
        "doc_code": "LOG-718A-01",
        "filename": "LOG-718A-01_ShiftLog_3rdShift.txt",
        "title": "Handwritten 3rd Shift Log — Part #718-A Inconel 718 Coolant Brix & Ceramic Check",
        "doc_type": "shift_log",
        "source_format": "handwritten_ocr",
        "raw_text": """HANDWRITTEN SHIFT TURNOVER LOG (OCR TRANSCRIPT)
Document ID: LOG-718A-01
Part Number: 718-A
Revision: C
Material: Inconel 718 (AMS 5662)
Machine: Okuma Genos M560-V (Cell 04)
Operation: OP20/OP25 Inconel Fuel Manifold
Author: S. Okafor (3rd Shift Machinist)
Date: 2026-03-01
Actual Run Time: 50.5 min

SHIFT HANDOVER NOTES:
Ran 8 manifolds on Rev C (SS-718A-02). Ceramic T02 at 720 SFM / 33 IPM cut clean like butter with air blast only — cut 13 min off old Rev B cycle!
Heads up for 1st shift: refractometer read 6.5% Brix at 02:00 AM and T08 cross-port drill started squealing immediately. Topped up Blaser Synergy 735 to 9.5% Brix and drill load dropped 18%.
DO NOT run Inconel 718 below 9% coolant concentration on T05/T08. Also T14 lollipop deburr completely eliminated manual bench deburring.
""",
    },

    # --- PART IMP-8840 (5-Axis Cryogenic Impeller — 17-4PH Stainless) ---
    {
        "doc_code": "SS-8840-01",
        "filename": "SS-8840-01_SetupSheet_RevB.txt",
        "title": "CNC Setup Sheet — Part #IMP-8840 Rev B (5-Axis Swarf Milling)",
        "doc_type": "setup_sheet",
        "source_format": "scanned_pdf_ocr",
        "raw_text": """ACME PRECISION AEROSPACE — PRODUCTION CNC SETUP SHEET
Document ID: SS-8840-01
Part Number: IMP-8840
Revision: B
Part Name: 5-Axis Cryogenic Impeller
Material: 17-4PH Stainless Steel (H900 Condition, 40 HRC)
Machine: DMG MORI DMU 50 3rd Gen (Cell 01)
Operation: OP30 5-Axis Blade Rough & Swarf Finish
Author: Priya Nair (Aero Eng)
Date: 2025-10-18
Planned Cycle Time: 88.0 min
Actual Run Time: 92.0 min
Setup Time: 110 min

FIXTURING:
Zero-point Erowa ITS 148 chuck on C-axis rotary table; center bore mandrel pull-down bolt torqued to 45 ft-lbs.

TOOLING & FEEDS / SPEEDS:
- T03 | 3/8" 5-Flute Bullnose Carbide End Mill (0.060" CR, AlTiN) | Rough Hub & Channels | 260 SFM | 2650 RPM | 26.5 IPM | 0.0020 IPT | DOC 0.080" | Flood Coolant 10%
- T12 | 1/4" 4-Flute Tapered Ballnose Carbide (3° Taper, AlTiCrN, Shrink-Fit) | Finish Splitter & Main Blades | 240 SFM | 3650 RPM | 22.0 IPM | 0.0015 IPT | Stepover 10% (0.012") | High-Pressure Flood
- T16 | 1/8" 4-Flute Ballnose Carbide | Leading-Edge Blend R0.015" | 210 SFM | 6400 RPM | 19.2 IPM | 0.00075 IPT | Stepover 0.005" | Flood Coolant

SHOP NOTES:
Keep T12 strictly at 3,650 RPM (240 SFM). Running above 4,000 RPM excites thin splitter blade resonance at 0.032" wall thickness.
""",
    },
    {
        "doc_code": "TRV-8840-01",
        "filename": "TRV-8840-01_Traveler_LotL260410.txt",
        "title": "Scanned Shop Traveler — Part #IMP-8840 Rev B (Lot L26-0410, 5 pcs)",
        "doc_type": "traveler",
        "source_format": "scanned_traveler_ocr",
        "raw_text": """SHOP FLOOR ROUTER / TRAVELER — SCANNED OCR CAPTURE
Document ID: TRV-8840-01
Work Order: WO-2026-2910
Lot Number: L26-0410
Part Number: IMP-8840
Revision: B
Material: 17-4PH Stainless Steel (H900)
Machine: DMG MORI DMU 50 3rd Gen (Cell 01)
Operation: OP30 5-Axis Impeller Blades
Author: H. Lindqvist (QA)
Date: 2026-01-11
Planned Cycle Time: 88.0 min
Actual Run Time: 92.5 min
Setup Time: 115 min
Good Qty: 5
Scrap Qty: 0

INSPECTION & RUN LOG:
5-piece flight-hardware lot completed with zero NCRs.
CMM Zeiss Calypso blade profile scan: max deviation +0.0007" / -0.0005" (tolerance ±0.0015").
Actual cycle ran 4.5 min over standard due to mandatory tool-breakage laser check between every 2 channels.
""",
    },
    {
        "doc_code": "LOG-8840-01",
        "filename": "LOG-8840-01_ShiftLog_ChatterFix.txt",
        "title": "Handwritten 2nd Shift Log — Part #IMP-8840 Splitter Blade Chatter Harmonics",
        "doc_type": "shift_log",
        "source_format": "handwritten_ocr",
        "raw_text": """HANDWRITTEN SHIFT TURNOVER LOG (OCR TRANSCRIPT)
Document ID: LOG-8840-01
Part Number: IMP-8840
Revision: B
Material: 17-4PH Stainless Steel (H900)
Machine: DMG MORI DMU 50 3rd Gen (Cell 01)
Operation: OP30 Blade Finish
Author: Carlos Mendez (2nd Shift 5-Axis Lead)
Date: 2026-01-09
Actual Run Time: 91.0 min

SHIFT HANDOVER NOTES:
On IMP-8840 first piece, the CAM post had T12 tapered ballnose programmed at 4,200 RPM (275 SFM) — caused nasty singing chatter halfway down the thin 0.032" splitter blades.
Dialed spindle speed down to 3,650 RPM (240 SFM) and 22 IPM with 10% stepover, plus packed modeling clay/wax damping compound in finished adjacent channels during final spring pass.
Result: mirror finish (12 Ra) with zero chatter marks! Updated SS-8840-01 with 3,650 RPM sweet spot.
""",
    },

    # --- PART SFT-2190 (Precision Servo Spindle Shaft — 4140 Pre-Hard) ---
    {
        "doc_code": "SS-2190-01",
        "filename": "SS-2190-01_SetupSheet_RevC.txt",
        "title": "CNC Setup Sheet — Part #SFT-2190 Rev C (Superseded Mill-Turn)",
        "doc_type": "setup_sheet",
        "source_format": "scanned_pdf_ocr",
        "raw_text": """ACME PRECISION AEROSPACE — LEGACY CNC SETUP SHEET
Document ID: SS-2190-01
Part Number: SFT-2190
Revision: C
Part Name: Precision Servo Spindle Shaft
Material: 4140 Pre-Hardened Steel (28-32 HRC)
Machine: Mazak Integrex i-200S (Cell 05)
Operation: OP10/OP20 Turn Journals & Mill Keyway
Author: R. Kowalski
Date: 2025-04-02
Planned Cycle Time: 16.5 min
Actual Run Time: 17.8 min
Setup Time: 45 min

TOOLING & FEEDS / SPEEDS:
- T01 | CNMG432-PM Carbide Turning Insert (Grade 4325) | OD Rough Turn | 580 SFM | 1480 RPM | 0.012 IPR | DOC 0.100" | Flood Coolant
- T03 | VNMG331-PF Cermet Finish Insert | Finish Bearing Journals | 680 SFM | 1730 RPM | 0.004 IPR | DOC 0.012" | Flood Coolant
- T10 | 3/8" 4-Flute Carbide End Mill (Live Tooling) | Mill Drive Keyway | 320 SFM | 3260 RPM | 18.0 IPM | 0.0014 IPT | DOC 0.060" | Flood Coolant

NOTES:
Ran between collet chuck and live tailstock center without steady rest. Adequate for Rev C ±0.0005" journal tolerance, but NOT capable of Rev D ±0.0002" cylindricity. Superseded by SS-2190-02.
""",
    },
    {
        "doc_code": "SS-2190-02",
        "filename": "SS-2190-02_SetupSheet_RevD.txt",
        "title": "CNC Setup Sheet — Part #SFT-2190 Rev D (Steady Rest + ±0.0002\" Journal)",
        "doc_type": "setup_sheet",
        "source_format": "scanned_pdf_ocr",
        "raw_text": """ACME PRECISION AEROSPACE — PRODUCTION CNC SETUP SHEET
Document ID: SS-2190-02
Part Number: SFT-2190
Revision: D
Part Name: Precision Servo Spindle Shaft
Material: 4140 Pre-Hardened Steel (28-32 HRC)
Machine: Mazak Integrex i-200S (Cell 05)
Operation: OP10/OP20 Precision Journal Turn & Live-Tool Keyway
Author: Elena Rostova, PE
Date: 2026-02-26
Planned Cycle Time: 18.0 min
Actual Run Time: 19.4 min
Setup Time: 60 min

REVISION D CHANGES (ECN-2026-0305):
Rear bearing journal tightened to 1.5000" +0.0000/-0.0004" with 0.0002" cylindricity TIR.
Mandatory SMW-Autoblok hydraulic steady rest engaged at Z-6.500" before finish journal passes.

TOOLING & FEEDS / SPEEDS:
- T01 | CNMG432-PM Carbide Turning Insert (GC4425) | OD Rough Turn | 600 SFM | 1530 RPM | 0.011 IPR | DOC 0.090" | Flood Coolant
- T03 | DCMT32.51-PF Wiper Cermet Insert (T1500A) | Finish Bearing Journals (2 Spring Passes) | 720 SFM | 1835 RPM | 0.0035 IPR | DOC 0.008" | Flood Coolant
- T10 | 3/8" 5-Flute AlTiN Carbide End Mill (Live Tooling) | Mill Drive Keyway | 340 SFM | 3460 RPM | 20.8 IPM | 0.0012 IPT | DOC 0.050" | Flood Coolant

CRITICAL REQUIREMENT:
Run 20-minute Mazak spindle thermal warmup macro (O9001) prior to first part after idle > 4 hours.
""",
    },
    {
        "doc_code": "TRV-2190-01",
        "filename": "TRV-2190-01_Traveler_LotL261102.txt",
        "title": "Scanned Shop Traveler — Part #SFT-2190 Rev D (Lot L26-1102, 25 pcs)",
        "doc_type": "traveler",
        "source_format": "scanned_traveler_ocr",
        "raw_text": """SHOP FLOOR ROUTER / TRAVELER — SCANNED OCR CAPTURE
Document ID: TRV-2190-01
Work Order: WO-2026-3995
Lot Number: L26-1102
Part Number: SFT-2190
Revision: D
Material: 4140 Pre-Hardened Steel (28-32 HRC)
Machine: Mazak Integrex i-200S (Cell 05)
Operation: OP10/OP20 Complete
Author: A. Nguyen (QA)
Date: 2026-03-04
Planned Cycle Time: 18.0 min
Actual Run Time: 19.4 min
Setup Time: 62 min
Good Qty: 25
Scrap Qty: 0

INSPECTION SUMMARY:
All 25 shafts passed Mahr air-gage check on rear bearing journal: average 1.4998", max cylindricity 0.00014" TIR (spec 0.0002").
Wiper cermet T03 at 720 SFM / 0.0035 IPR held 8 Ra finish across entire 25-piece lot on a single insert corner.
""",
    },
    {
        "doc_code": "LOG-2190-01",
        "filename": "LOG-2190-01_ShiftLog_ThermalWarmup.txt",
        "title": "Handwritten 1st Shift Log — Part #SFT-2190 Cold Spindle Drift Warning",
        "doc_type": "shift_log",
        "source_format": "handwritten_ocr",
        "raw_text": """HANDWRITTEN SHIFT TURNOVER LOG (OCR TRANSCRIPT)
Document ID: LOG-2190-01
Part Number: SFT-2190
Revision: D
Material: 4140 Pre-Hardened Steel (28-32 HRC)
Machine: Mazak Integrex i-200S (Cell 05)
Operation: OP20 Bearing Journal Finish
Author: Ray Delgado (1st Shift Turning Lead)
Date: 2026-03-09
Actual Run Time: 19.2 min

SHIFT HANDOVER NOTES:
Monday morning 06:00 AM startup: shop floor was 64 deg F. Skipped half of warmup on setup bar and saw X-axis drift +0.00035" over first 3 parts!
Let O9001 run the full 20 minutes until headstock temp stabilized at 82 deg F, re-zeroed T03 wear offset, and held 0.0001" repeatability all shift.
Never skip the 20-min warmup macro on SFT-2190 Rev D.
""",
    },

    # --- PART HSG-5520 (Avionics Gimbal Housing — 7075-T651 Aluminum) ---
    {
        "doc_code": "SS-5520-01",
        "filename": "SS-5520-01_SetupSheet_RevB.txt",
        "title": "CNC Setup Sheet — Part #HSG-5520 Rev B (High-Speed 7075-T651 Machining)",
        "doc_type": "setup_sheet",
        "source_format": "scanned_pdf_ocr",
        "raw_text": """ACME PRECISION AEROSPACE — PRODUCTION CNC SETUP SHEET
Document ID: SS-5520-01
Part Number: HSG-5520
Revision: B
Part Name: Avionics Gimbal Housing
Material: 7075-T651 Aluminum Plate
Machine: Makino PS95 14k RPM VMC (Cell 03)
Operation: OP10/OP20 High-Speed Pocket & Thin-Wall Rib Finish
Author: David Chen (Mfg Eng)
Date: 2025-11-28
Planned Cycle Time: 12.5 min
Actual Run Time: 11.8 min
Setup Time: 35 min

FIXTURING:
Dedicated Pierson vacuum pallet + 4 toe clamps at 18 ft-lbs max (do NOT over-torque or 0.045" floor bows +0.003" after unclamping).

TOOLING & FEEDS / SPEEDS:
- T01 | 1/2" 3-Flute ZrN-Coated Polished Carbide End Mill | Adaptive Pocket Rough | 1100 SFM | 8400 RPM | 125.0 IPM | 0.0050 IPT | DOC 0.750" / RDOC 0.075" | MQL Air-Oil Mist
- T04 | 3/8" 3-Flute Uncoated Polished Carbide End Mill | Finish Thin Walls (0.045") | 1200 SFM | 12200 RPM | 110.0 IPM | 0.0030 IPT | DOC 0.250" / RDOC 0.008" | MQL Air-Oil Mist
- T09 | 0.2500" Carbide Chucking Reamer | Datum-B Dowel Bore ±0.0003" | 250 SFM | 3820 RPM | 22.9 IPM | 0.0060 IPR | Flood Coolant

SHOP NOTES:
Always rough both sides before final skim on thin floor to relieve 7075-T651 residual plate stress.
""",
    },
    {
        "doc_code": "TRV-5520-01",
        "filename": "TRV-5520-01_Traveler_LotL260955.txt",
        "title": "Scanned Shop Traveler — Part #HSG-5520 Rev B (Lot L26-0955, 40 pcs)",
        "doc_type": "traveler",
        "source_format": "scanned_traveler_ocr",
        "raw_text": """SHOP FLOOR ROUTER / TRAVELER — SCANNED OCR CAPTURE
Document ID: TRV-5520-01
Work Order: WO-2026-3740
Lot Number: L26-0955
Part Number: HSG-5520
Revision: B
Material: 7075-T651 Aluminum Plate
Machine: Makino PS95 (Cell 03)
Operation: OP10/OP20 High-Speed Pocket & Dowel Ream
Author: T. Brooks (QA)
Date: 2026-02-18
Planned Cycle Time: 12.5 min
Actual Run Time: 11.8 min
Setup Time: 30 min
Good Qty: 40
Scrap Qty: 0

NOTES:
Fastest batch run to date: 11.8 min/pc actual (-0.7 min under standard). Flatness held 0.0008" across 8.5" span with vacuum pallet + 18 ft-lbs toe-clamp limit.
""",
    },

    # --- PART VLV-309 (Subsea Check Valve Body — Duplex 2205 Stainless) ---
    {
        "doc_code": "SS-309-01",
        "filename": "SS-309-01_SetupSheet_RevA.txt",
        "title": "CNC Setup Sheet — Part #VLV-309 Rev A (Duplex 2205 Deep Drill & NPT Tap)",
        "doc_type": "setup_sheet",
        "source_format": "scanned_pdf_ocr",
        "raw_text": """ACME PRECISION AEROSPACE — PRODUCTION CNC SETUP SHEET
Document ID: SS-309-01
Part Number: VLV-309
Revision: A
Part Name: Subsea Check Valve Body
Material: Duplex 2205 Stainless Steel (UNS S32205)
Machine: Okuma Genos M560-V (Cell 04)
Operation: OP10 Valve Seat Bore, Deep Gallery & 1/2-14 NPT Thread
Author: Priya Nair (Aero Eng)
Date: 2025-12-03
Planned Cycle Time: 32.0 min
Actual Run Time: 34.0 min
Setup Time: 50 min

TOOLING & FEEDS / SPEEDS:
- T01 | 5/8" 5-Flute TiAlSiN Carbide End Mill | Face & Seat Counterbore | 140 SFM | 855 RPM | 10.7 IPM | 0.0025 IPT | DOC 0.080" | Heavy-Duty Sulfurized Flood Coolant
- T06 | 0.703" Carbide Parabolic Drill (5xD Coolant-Thru) | Pre-Drill 1/2-14 NPT Port | 115 SFM | 625 RPM | 3.1 IPM | 0.0050 IPR | Peck 0.120" | 1000 PSI TSC
- T12 | 1/2-14 NPT Steam-Oxide Spiral-Flute Tap (OSG EXOPRO) | Rigid Tap NPT Port | 25 SFM | 115 RPM | 8.2 IPM | 0.0714 IPR | Pitch 14 TPI | Neat Tapping Oil + Flood

SHOP NOTES:
Duplex 2205 work-hardens rapidly if feed dwells. Maintain continuous positive chip load (minimum 0.0025 IPT on T01) and NEVER let drill dwell at bottom of peck retract.
""",
    },
]


# Extra un-ingested sample files placed in samples/incoming/ for interactive Upload demo
INCOMING_DEMO_FILES = [
    {
        "filename": "SS-402B-03_SetupSheet_RevC_ECN.txt",
        "content": """ACME PRECISION AEROSPACE — PRODUCTION CNC SETUP SHEET (NEW RELEASE)
Document ID: SS-402B-03
Part Number: 402-B
Revision: C
Part Name: Titanium Hydraulic Actuator Block
Material: Ti-6Al-4V Grade 5 Titanium
Machine: Haas UMC-750 (Cell 02)
Operation: OP20 Main Pocket, Enlarged R0.188 Fillet & Spool Bore (Rev C)
Author: Elena Rostova, PE
Date: 2026-03-18
Planned Cycle Time: 37.0 min
Actual Run Time: 37.5 min
Setup Time: 55 min

REVISION C CHANGES (ECN-2026-0412):
Increased internal pocket corner fillet from R0.125" to R0.188" to eliminate fatigue stress riser.
Switched T04 finish tool to 3/8" 5-Flute AlTiN Variable-Helix with 0.060" corner radius and tightened spool bore concentricity to 0.0003" TIR.

TOOLING & FEEDS / SPEEDS:
- T01 | 5/8" 5-Flute Variable-Helix AlTiN Carbide End Mill | HEM Trochoidal Rough Pocket | 190 SFM | 1160 RPM | 17.4 IPM | 0.0030 IPT | DOC 0.650" / RDOC 0.050" | 1000 PSI TSC Coolant
- T04 | 3/8" 5-Flute AlTiN End Mill (0.060" CR, Shrink-Fit) | Finish R0.188 Corner Fillets & Pocket | 170 SFM | 1730 RPM | 19.0 IPM | 0.0022 IPT | DOC 0.025" | 1000 PSI TSC Coolant
- T07 | 1.1250" Micro-Adjustable Precision Boring Head | Final Spool Bore 0.0003" TIR | 150 SFM | 510 RPM | 2.6 IPM | 0.0050 IPR | DOC 0.006" | 1000 PSI TSC Coolant

SHOP NOTES:
Validated on 3 first-article titanium blocks. 37.5 min actual cycle time, 14 Ra finish, zero chatter.
""",
    },
    {
        "filename": "LOG-309-01_ShiftLog_TapLife.txt",
        "content": """HANDWRITTEN SHIFT TURNOVER LOG (OCR TRANSCRIPT)
Document ID: LOG-309-01
Part Number: VLV-309
Revision: A
Material: Duplex 2205 Stainless Steel
Machine: Okuma Genos M560-V (Cell 04)
Operation: OP10 1/2-14 NPT Rigid Tap
Author: M. Alverez (2nd Shift)
Date: 2026-03-17
Actual Run Time: 33.5 min

SHIFT HANDOVER NOTES:
Switched to neat sulfurized tapping paste brushed directly on T12 before each NPT hole. Spindle torque dropped from 62% to 41% and tap lasted 28 bodies without thread tearing.
Keep 115 RPM / 25 SFM — do not speed up!
""",
    },
]


# Mock live Production Orders table wired to Revision Guard
PRODUCTION_ORDERS_SEED = [
    {
        "order_number": "WO-2026-4102",
        "part_number": "402-B",
        "quantity": 24,
        "work_center": "Cell 02 · Haas UMC-750",
        "assigned_setup_doc_code": "SS-402B-02",
        "assigned_revision": "B",
        "status": "READY",
        "due_date": "2026-03-26",
        "operator": "Marcus Vega",
        "priority": "HIGH",
    },
    {
        "order_number": "WO-2026-4118",
        "part_number": "402-B",
        "quantity": 12,
        "work_center": "Cell 02 · Haas UMC-750",
        "assigned_setup_doc_code": "SS-402B-02",
        "assigned_revision": "B",
        "status": "IN_PROGRESS",
        "due_date": "2026-03-24",
        "operator": "J. Morales",
        "priority": "URGENT",
    },
    {
        "order_number": "WO-2026-4088",
        "part_number": "718-A",
        "quantity": 10,
        "work_center": "Cell 04 · Okuma Genos M560-V",
        "assigned_setup_doc_code": "SS-718A-01",
        "assigned_revision": "B",  # Outdated! Part 718-A is already at Rev C -> Revision Guard blocks it!
        "status": "BLOCKED_REV_MISMATCH",
        "due_date": "2026-03-23",
        "operator": "S. Okafor",
        "priority": "URGENT",
    },
    {
        "order_number": "WO-2026-4125",
        "part_number": "718-A",
        "quantity": 8,
        "work_center": "Cell 04 · Okuma Genos M560-V",
        "assigned_setup_doc_code": "SS-718A-02",
        "assigned_revision": "C",
        "status": "RELEASED",
        "due_date": "2026-03-29",
        "operator": "S. Okafor",
        "priority": "NORMAL",
    },
    {
        "order_number": "WO-2026-4094",
        "part_number": "SFT-2190",
        "quantity": 30,
        "work_center": "Cell 05 · Mazak Integrex i-200S",
        "assigned_setup_doc_code": "SS-2190-01",
        "assigned_revision": "C",  # Outdated! Part SFT-2190 is already at Rev D -> Revision Guard blocks it!
        "status": "BLOCKED_REV_MISMATCH",
        "due_date": "2026-03-25",
        "operator": "Ray Delgado",
        "priority": "HIGH",
    },
    {
        "order_number": "WO-2026-4130",
        "part_number": "IMP-8840",
        "quantity": 6,
        "work_center": "Cell 01 · DMG MORI DMU 50",
        "assigned_setup_doc_code": "SS-8840-01",
        "assigned_revision": "B",
        "status": "IN_PROGRESS",
        "due_date": "2026-03-27",
        "operator": "Carlos Mendez",
        "priority": "HIGH",
    },
    {
        "order_number": "WO-2026-4134",
        "part_number": "HSG-5520",
        "quantity": 50,
        "work_center": "Cell 03 · Makino PS95",
        "assigned_setup_doc_code": "SS-5520-01",
        "assigned_revision": "B",
        "status": "RELEASED",
        "due_date": "2026-03-30",
        "operator": "L. Park",
        "priority": "NORMAL",
    },
    {
        "order_number": "WO-2026-4141",
        "part_number": "VLV-309",
        "quantity": 16,
        "work_center": "Cell 04 · Okuma Genos M560-V",
        "assigned_setup_doc_code": "SS-309-01",
        "assigned_revision": "A",
        "status": "READY",
        "due_date": "2026-04-02",
        "operator": "M. Alverez",
        "priority": "NORMAL",
    },
]
