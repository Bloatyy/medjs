import { MEDICINE_CATEGORIES, DOSAGE_FORMS } from '@medicare/shared';

/**
 * The MediCare+ catalogue dataset.
 *
 * Entries cover all six catalogue categories, a mix of prescription and
 * over-the-counter items, and include out-of-stock and low-stock entries so
 * every catalogue feature (search, filter, sort, pagination, stock badges)
 * can be exercised with realistic data. Descriptions are informational only
 * and never substitute for professional medical advice.
 */
/** The catalogue entries; the product photo is attached below. */
const CATALOGUE = [
  // ---------------------------------------------------------------------
  // PRESCRIPTION — antibiotics, acid control, pain relief, respiratory
  // ---------------------------------------------------------------------
  {
    name: 'Amoxicillin 500 mg Capsules',
    slug: 'amoxicillin-500-capsules',
    description:
      'Amoxicillin is a broad-spectrum penicillin antibiotic used to treat a wide range of bacterial infections of the throat, ear, chest, urinary tract and skin. It should be taken exactly as prescribed and the full course completed even if symptoms improve. Consult your doctor before use if you are allergic to penicillin.',
    brand: 'Mox (Sun Pharma)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 89,
    mrp: 120,
    stock: 42,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.CAPSULE,
    strength: '500 mg',
    packSize: '10 Capsules',
    isActive: true,
  },
  {
    name: 'Azithromycin 500 mg Tablets',
    slug: 'azithromycin-500-tablets',
    description:
      'Azithromycin is a macrolide antibiotic prescribed for respiratory tract infections, skin and soft-tissue infections, and certain sexually transmitted infections. A short three to five day course is often sufficient. Take on an empty stomach for best absorption and complete the full course as directed.',
    brand: 'Azithral (Alembic)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 145,
    mrp: 180,
    stock: 0,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '500 mg',
    packSize: '5 Tablets',
    isActive: true,
  },
  {
    name: 'Augmentin 625 Duo Tablets',
    slug: 'augmentin-625-duo-tablets',
    description:
      'A combination of amoxicillin and clavulanic acid prescribed when resistance to plain penicillin is suspected. Commonly used for sinus infections, pneumonia, dental infections and complicated UTIs. Take with food to reduce the chance of stomach upset.',
    brand: 'Augmentin (GSK)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 232,
    mrp: 275,
    stock: 38,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '625 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Cefixime 200 mg Tablets',
    slug: 'cefixime-200-tablets',
    description:
      'A third-generation cephalosporin antibiotic used to treat bacterial infections of the ear, throat, lungs, urinary tract and gonorrhoea. Works by preventing bacterial cell wall formation. Finish the complete course even if you feel better earlier.',
    brand: 'Taxim-O (Alkem)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 132,
    mrp: 165,
    stock: 27,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '200 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Ciprofloxacin 500 mg Tablets',
    slug: 'ciprofloxacin-500-tablets',
    description:
      'A fluoroquinolone antibiotic prescribed for urinary tract infections, traveller\u2019s diarrhoea, bone and joint infections. Avoid dairy products and antacids around the time of a dose. Not recommended for children, pregnant women or during breastfeeding unless specifically prescribed.',
    brand: 'Ciplox (Cipla)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 95,
    mrp: 130,
    stock: 56,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '500 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Pantoprazole 40 mg Tablets',
    slug: 'pantoprazole-40-tablets',
    description:
      'A proton pump inhibitor that reduces stomach acid production. Used for gastro-oesophageal reflux disease (GERD), peptic ulcers and Zollinger-Ellison syndrome. Take 30 to 60 minutes before the first meal of the day for best results.',
    brand: 'Pantop (Aristo)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 68,
    mrp: 92,
    stock: 110,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '40 mg',
    packSize: '15 Tablets',
    isActive: true,
  },
  {
    name: 'Omeprazole 20 mg Capsules',
    slug: 'omeprazole-20-capsules',
    description:
      'A widely used proton pump inhibitor for heartburn, acid reflux and gastric ulcers. Swallow the capsule whole with water, ideally before breakfast. Long-term use should be reviewed with your doctor.',
    brand: 'Omez (Dr. Reddy\u2019s)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 72,
    mrp: 98,
    stock: 85,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.CAPSULE,
    strength: '20 mg',
    packSize: '15 Capsules',
    isActive: true,
  },
  {
    name: 'Montelukast 10 mg Tablets',
    slug: 'montelukast-10-tablets',
    description:
      'A leukotriene receptor antagonist used for long-term control of asthma and to relieve symptoms of seasonal allergic rhinitis. Taken once daily in the evening. Not a rescue inhaler — do not use for acute asthma attacks.',
    brand: 'Montair (Cipla)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 168,
    mrp: 210,
    stock: 5,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '10 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Levocetirizine 5 mg Tablets',
    slug: 'levocetirizine-5-tablets',
    description:
      'A second-generation antihistamine prescribed for allergic rhinitis, hives and other allergy symptoms with less drowsiness than older antihistamines. One tablet in the evening is the usual adult dose.',
    brand: 'Levocet (Dr. Reddy\u2019s)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 54,
    mrp: 78,
    stock: 95,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '5 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Cetirizine 10 mg Tablets',
    slug: 'cetirizine-10-tablets',
    description:
      'A long-acting antihistamine used to relieve the symptoms of hay fever, chronic urticaria and other allergic conditions including runny nose, sneezing, itchy eyes and skin rashes. Taken once daily.',
    brand: 'Cetzine (GSK)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 28,
    mrp: 40,
    stock: 120,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '10 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Dolo 650 Paracetamol Tablets',
    slug: 'dolo-650-paracetamol-tablets',
    description:
      'Paracetamol is the most widely used fever reducer and mild pain reliever. Suitable for headaches, body aches, toothache and fever. Do not exceed four grams in 24 hours and avoid alcohol while taking paracetamol.',
    brand: 'Dolo 650 (Micro Labs)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 32,
    mrp: 45,
    stock: 240,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '650 mg',
    packSize: '15 Tablets',
    isActive: true,
  },
  {
    name: 'Ibuprofen 400 mg Tablets',
    slug: 'ibuprofen-400-tablets',
    description:
      'A non-steroidal anti-inflammatory drug (NSAID) used for pain, inflammation and fever including menstrual cramps, dental pain and joint pain. Take with food to minimise stomach irritation.',
    brand: 'Brufen 400 (Abbott)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 48,
    mrp: 65,
    stock: 160,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '400 mg',
    packSize: '15 Tablets',
    isActive: true,
  },
  {
    name: 'Diclofenac 50 mg Tablets',
    slug: 'diclofenac-50-tablets',
    description:
      'An NSAID commonly prescribed for back pain, osteoarthritis and acute musculoskeletal pain. Use the lowest effective dose for the shortest time. Not recommended for patients with a history of peptic ulcer or cardiovascular disease without medical review.',
    brand: 'Voveran 50 (Novartis)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 54,
    mrp: 72,
    stock: 18,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '50 mg',
    packSize: '15 Tablets',
    isActive: true,
  },
  {
    name: 'Prednisolone 5 mg Tablets',
    slug: 'prednisolone-5-tablets',
    description:
      'A corticosteroid used to treat inflammatory and autoimmune conditions including asthma flare-ups, rheumatoid arthritis and severe allergic reactions. Never stop suddenly after long-term use — taper the dose as advised by your doctor.',
    brand: 'Omnacortil (Macleods)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 62,
    mrp: 88,
    stock: 46,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '5 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Salbutamol 100 mcg Inhaler',
    slug: 'salbutamol-100mcg-inhaler',
    description:
      'A fast-acting bronchodilator used to relieve wheezing, shortness of breath and chest tightness caused by asthma or chronic obstructive pulmonary disease (COPD). Provides relief within minutes. Keep as a rescue inhaler alongside any long-term controller medication.',
    brand: 'Asthalin (Cipla)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 158,
    mrp: 195,
    stock: 32,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.INHALER,
    strength: '100 mcg / dose',
    packSize: '200 Doses',
    isActive: true,
  },
  {
    name: 'Ofloxacin 200 mg Tablets',
    slug: 'ofloxacin-200-tablets',
    description:
      'A fluoroquinolone antibiotic used for urinary and respiratory tract infections. This catalogue entry is currently deactivated and will not appear in the public store — used internally to test visibility rules.',
    brand: 'Oflox (Cipla)',
    category: MEDICINE_CATEGORIES.PRESCRIPTION,
    price: 74,
    mrp: 96,
    stock: 18,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '200 mg',
    packSize: '10 Tablets',
    isActive: false,
  },

  // ---------------------------------------------------------------------
  // WELLNESS — vitamins, minerals, supplements
  // ---------------------------------------------------------------------
  {
    name: 'Vitamin D3 60,000 IU Softgels',
    slug: 'vitamin-d3-60000-iu-softgels',
    description:
      'High-strength weekly vitamin D3 supplement for adults with low vitamin D levels. Supports bone health, calcium absorption and immune function. Typically taken once weekly for eight weeks, then reassessed by your doctor.',
    brand: 'Uprise-D3 (Alkem)',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 249,
    mrp: 320,
    stock: 85,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.CAPSULE,
    strength: '60,000 IU',
    packSize: '8 Softgels',
    isActive: true,
  },
  {
    name: 'Vitamin C 1000 mg Chewable Tablets',
    slug: 'vitamin-c-1000-chewable-tablets',
    description:
      'Chewable orange-flavoured vitamin C for daily immune support, skin health and collagen formation. Each tablet delivers 1000 mg of ascorbic acid. Suitable for adults and children over 12.',
    brand: 'Limcee (Abbott)',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 185,
    mrp: 220,
    stock: 148,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '1000 mg',
    packSize: '30 Tablets',
    isActive: true,
  },
  {
    name: 'Calcium 500 mg with Vitamin D3 Tablets',
    slug: 'calcium-500-vitamin-d3-tablets',
    description:
      'Combination of calcium carbonate and vitamin D3 to support bone and dental health. Recommended for adolescents, pregnant and nursing women, post-menopausal women and older adults at risk of osteoporosis.',
    brand: 'Shelcal 500 (Elder)',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 310,
    mrp: 395,
    stock: 76,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '500 mg + 250 IU',
    packSize: '30 Tablets',
    isActive: true,
  },
  {
    name: 'Omega-3 Fish Oil 1000 mg Softgels',
    slug: 'omega-3-fish-oil-1000-softgels',
    description:
      'Concentrated fish oil providing EPA and DHA omega-3 fatty acids that support heart, brain and joint health. Molecularly distilled for high purity and low mercury content. Take one or two softgels daily with a meal.',
    brand: 'Seven Seas (Procter & Gamble)',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 575,
    mrp: 720,
    stock: 0,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.CAPSULE,
    strength: '1000 mg',
    packSize: '60 Softgels',
    isActive: true,
  },
  {
    name: 'Multivitamin Daily Tablets',
    slug: 'multivitamin-daily-tablets',
    description:
      'A complete once-a-day multivitamin and multimineral supplement with 23 essential nutrients. Fills everyday dietary gaps and supports energy, immunity and overall well-being. Suitable for adult men and women.',
    brand: 'Revital H (Sun Pharma)',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 399,
    mrp: 499,
    stock: 92,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: 'Daily blend',
    packSize: '30 Tablets',
    isActive: true,
  },
  {
    name: 'Zinc 50 mg Tablets',
    slug: 'zinc-50-tablets',
    description:
      'Elemental zinc supplement that supports immune function, wound healing and skin health. Often taken alongside vitamin C during cold and flu season. Not for long-term use without medical review.',
    brand: 'Zincovit (Apex)',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 165,
    mrp: 199,
    stock: 4,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '50 mg',
    packSize: '30 Tablets',
    isActive: true,
  },
  {
    name: 'Vitamin B-Complex Tablets',
    slug: 'vitamin-b-complex-tablets',
    description:
      'Balanced combination of all eight B vitamins (B1, B2, B3, B5, B6, B7, B9, B12) to support nerve function, energy metabolism and red blood cell production. Suitable for vegetarians and those on restrictive diets.',
    brand: 'Becosules (Pfizer)',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 98,
    mrp: 135,
    stock: 180,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.CAPSULE,
    strength: 'Daily blend',
    packSize: '20 Capsules',
    isActive: true,
  },
  {
    name: 'Iron + Folic Acid Tablets',
    slug: 'iron-folic-acid-tablets',
    description:
      'Ferrous ascorbate 100 mg with folic acid 1.5 mg, prescribed for iron-deficiency anaemia and routinely during pregnancy. Take on an empty stomach with vitamin C for better absorption. Mild dark stools are expected.',
    brand: 'Orofer XT (Emcure)',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 142,
    mrp: 178,
    stock: 55,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '100 mg + 1.5 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Biotin 10,000 mcg Tablets',
    slug: 'biotin-10000-tablets',
    description:
      'High-potency biotin (vitamin B7) supplement that supports healthy hair, skin and nails and helps convert food into energy. Popular adjunct during periods of hair thinning or brittle nails.',
    brand: 'HealthKart',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 499,
    mrp: 699,
    stock: 64,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '10,000 mcg',
    packSize: '60 Tablets',
    isActive: true,
  },
  {
    name: 'Magnesium Glycinate 400 mg Tablets',
    slug: 'magnesium-glycinate-400-tablets',
    description:
      'Chelated magnesium in its most bioavailable form. Supports muscle relaxation, nerve function, restful sleep and healthy magnesium levels. Gentler on the stomach than magnesium oxide.',
    brand: 'Carbamide Forte',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 649,
    mrp: 899,
    stock: 38,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '400 mg',
    packSize: '60 Tablets',
    isActive: true,
  },
  {
    name: 'Probiotic 20 Billion CFU Capsules',
    slug: 'probiotic-20-billion-capsules',
    description:
      'Daily probiotic blend with 10 strains of beneficial bacteria delivering 20 billion CFU per capsule. Supports healthy gut flora, digestion and immunity. Keep refrigerated after opening for maximum potency.',
    brand: 'Unived',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 849,
    mrp: 1099,
    stock: 22,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.CAPSULE,
    strength: '20 Billion CFU',
    packSize: '30 Capsules',
    isActive: true,
  },
  {
    name: 'Ashwagandha 600 mg Capsules',
    slug: 'ashwagandha-600-capsules',
    description:
      'Standardised KSM-66 ashwagandha root extract traditionally used to support stress resilience, sleep quality and energy levels. One capsule twice daily or as directed by your Ayurvedic practitioner.',
    brand: 'Himalaya',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 349,
    mrp: 475,
    stock: 110,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.CAPSULE,
    strength: '600 mg',
    packSize: '60 Capsules',
    isActive: true,
  },
  {
    name: 'Whey Protein Isolate 1 kg — Chocolate',
    slug: 'whey-protein-isolate-chocolate-1kg',
    description:
      'Fast-absorbing whey protein isolate with 27 g of protein per serving and minimal carbs or fat. Supports muscle recovery and lean body composition. Rich chocolate flavour, mixes cleanly in water or milk.',
    brand: 'MuscleBlaze',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 2499,
    mrp: 3299,
    stock: 25,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.POWDER,
    strength: '27 g protein / 33 g serving',
    packSize: '1 kg',
    isActive: true,
  },
  {
    name: 'Melatonin 5 mg Sleep Tablets',
    slug: 'melatonin-5-sleep-tablets',
    description:
      'Short-term sleep support for occasional insomnia and jet lag. Take one tablet 30 minutes before bedtime. Non-habit forming. Avoid driving or operating heavy machinery after taking.',
    brand: 'Nature\u2019s Bounty',
    category: MEDICINE_CATEGORIES.WELLNESS,
    price: 599,
    mrp: 799,
    stock: 48,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '5 mg',
    packSize: '60 Tablets',
    isActive: true,
  },

  // ---------------------------------------------------------------------
  // CHRONIC CARE — diabetes, cardiovascular, long-term conditions
  // ---------------------------------------------------------------------
  {
    name: 'Metformin 500 mg Tablets',
    slug: 'metformin-500-tablets',
    description:
      'First-line oral medication for type 2 diabetes. Metformin lowers blood sugar by reducing hepatic glucose production and improving insulin sensitivity. Take with meals to minimise gastrointestinal side effects.',
    brand: 'Glycomet (USV)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 36,
    mrp: 52,
    stock: 220,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '500 mg',
    packSize: '20 Tablets',
    isActive: true,
  },
  {
    name: 'Glimepiride 1 mg Tablets',
    slug: 'glimepiride-1-tablets',
    description:
      'A sulphonylurea that stimulates insulin release from the pancreas to control blood sugar in type 2 diabetes. Take 30 minutes before the first main meal. Monitor for hypoglycaemia, especially if meals are skipped.',
    brand: 'Amaryl 1 (Sanofi)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 54,
    mrp: 72,
    stock: 3,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '1 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Insulin Glargine 100 IU/ml Injection',
    slug: 'insulin-glargine-100iu-injection',
    description:
      'Long-acting basal insulin that provides a steady 24-hour blood sugar baseline for type 1 and type 2 diabetes. Inject subcutaneously once daily at the same time each day. Store refrigerated; the in-use pen can be kept at room temperature for 28 days.',
    brand: 'Lantus (Sanofi)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 1245,
    mrp: 1499,
    stock: 8,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.INJECTION,
    strength: '100 IU/ml',
    packSize: '3 ml Pen',
    isActive: true,
  },
  {
    name: 'Telmisartan 40 mg Tablets',
    slug: 'telmisartan-40-tablets',
    description:
      'An angiotensin receptor blocker used to treat high blood pressure and reduce cardiovascular risk. Taken once daily with or without food. Regular blood pressure and kidney function monitoring is recommended.',
    brand: 'Telma 40 (Glenmark)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 118,
    mrp: 145,
    stock: 70,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '40 mg',
    packSize: '15 Tablets',
    isActive: true,
  },
  {
    name: 'Amlodipine 5 mg Tablets',
    slug: 'amlodipine-5-tablets',
    description:
      'A calcium channel blocker that relaxes blood vessels to lower blood pressure and prevent angina. Taken once daily. Mild ankle swelling is a common side effect — report persistent swelling to your doctor.',
    brand: 'Amlong 5 (Micro Labs)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 44,
    mrp: 62,
    stock: 95,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '5 mg',
    packSize: '15 Tablets',
    isActive: true,
  },
  {
    name: 'Losartan 50 mg Tablets',
    slug: 'losartan-50-tablets',
    description:
      'An angiotensin II receptor antagonist prescribed for hypertension and diabetic kidney disease. Taken once daily. Avoid potassium supplements unless advised by your doctor.',
    brand: 'Losar 50 (Unichem)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 82,
    mrp: 108,
    stock: 60,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '50 mg',
    packSize: '15 Tablets',
    isActive: true,
  },
  {
    name: 'Atorvastatin 10 mg Tablets',
    slug: 'atorvastatin-10-tablets',
    description:
      'A statin medication that lowers LDL cholesterol and triglycerides and raises HDL. Prescribed to reduce the risk of heart attack and stroke. Taken once daily, preferably at night. Report unexplained muscle pain to your doctor.',
    brand: 'Atorva 10 (Zydus)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 96,
    mrp: 130,
    stock: 58,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '10 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Rosuvastatin 10 mg Tablets',
    slug: 'rosuvastatin-10-tablets',
    description:
      'A potent statin that reduces LDL cholesterol more effectively than many older statins at equivalent doses. Used for primary and secondary prevention of cardiovascular events. Taken once daily, any time of day.',
    brand: 'Rosuvas 10 (Sun Pharma)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 185,
    mrp: 240,
    stock: 42,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '10 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Clopidogrel 75 mg Tablets',
    slug: 'clopidogrel-75-tablets',
    description:
      'An antiplatelet medication used to prevent blood clots after heart attacks, strokes, or stent placement. Taken once daily, usually alongside low-dose aspirin. Tell your dentist or surgeon before any procedure.',
    brand: 'Clopilet 75 (Sun Pharma)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 128,
    mrp: 165,
    stock: 36,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '75 mg',
    packSize: '10 Tablets',
    isActive: true,
  },
  {
    name: 'Ecosprin 75 mg Low-Dose Aspirin',
    slug: 'ecosprin-75-aspirin',
    description:
      'Enteric-coated low-dose aspirin used long-term to prevent heart attacks and strokes in high-risk adults. The coating reduces stomach irritation. Taken once daily after food.',
    brand: 'Ecosprin 75 (USV)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 18,
    mrp: 28,
    stock: 300,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '75 mg',
    packSize: '14 Tablets',
    isActive: true,
  },
  {
    name: 'Levothyroxine 50 mcg Tablets',
    slug: 'levothyroxine-50-tablets',
    description:
      'Thyroid hormone replacement for hypothyroidism. Take on an empty stomach, 30 to 60 minutes before breakfast, with water only. Dose is adjusted based on TSH levels every 6 to 8 weeks initially.',
    brand: 'Eltroxin 50 (GSK)',
    category: MEDICINE_CATEGORIES.CHRONIC_CARE,
    price: 142,
    mrp: 175,
    stock: 88,
    requiresPrescription: true,
    dosageForm: DOSAGE_FORMS.TABLET,
    strength: '50 mcg',
    packSize: '120 Tablets',
    isActive: true,
  },

  // ---------------------------------------------------------------------
  // DIAGNOSTICS & DEVICES — home monitoring
  // ---------------------------------------------------------------------
  {
    name: 'Digital Blood Pressure Monitor',
    slug: 'digital-blood-pressure-monitor',
    description:
      'Clinically validated upper-arm automatic blood pressure monitor with Intellisense cuff technology for accurate, comfortable readings. Stores up to 60 readings for two users and detects irregular heartbeats.',
    brand: 'Omron HEM-7120',
    category: MEDICINE_CATEGORIES.DIAGNOSTICS,
    price: 1899,
    mrp: 2495,
    stock: 21,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.DEVICE,
    strength: 'Upper arm, 22–32 cm cuff',
    packSize: '1 Unit',
    isActive: true,
  },
  {
    name: 'Fingertip Pulse Oximeter',
    slug: 'fingertip-pulse-oximeter',
    description:
      'Compact fingertip pulse oximeter that measures blood oxygen saturation (SpO2) and pulse rate in seconds. OLED display with four display orientations. Essential for asthma, COPD and post-viral monitoring.',
    brand: 'Dr Trust',
    category: MEDICINE_CATEGORIES.DIAGNOSTICS,
    price: 849,
    mrp: 1099,
    stock: 0,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.DEVICE,
    strength: 'SpO2 70–100%',
    packSize: '1 Unit',
    isActive: true,
  },
  {
    name: 'Digital Thermometer',
    slug: 'digital-thermometer',
    description:
      'Fast and accurate digital thermometer for oral, underarm or rectal measurement in about 30 seconds. Flexible tip, waterproof body and audible fever alert. A must-have in every home medicine cabinet.',
    brand: 'Omron MC-246',
    category: MEDICINE_CATEGORIES.DIAGNOSTICS,
    price: 199,
    mrp: 299,
    stock: 164,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.DEVICE,
    strength: '32.0–42.9 °C',
    packSize: '1 Unit',
    isActive: true,
  },
  {
    name: 'Non-Contact Infrared Thermometer',
    slug: 'infrared-thermometer',
    description:
      'Non-contact forehead thermometer with one-second readings, fever alarm and memory for up to 32 measurements. Hygienic and ideal for infants, elderly or during contagious illness.',
    brand: 'HealthSense Accu-Scan',
    category: MEDICINE_CATEGORIES.DIAGNOSTICS,
    price: 1199,
    mrp: 1699,
    stock: 46,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.DEVICE,
    strength: 'Non-contact, 3–5 cm',
    packSize: '1 Unit',
    isActive: true,
  },
  {
    name: 'Blood Glucose Monitor Kit',
    slug: 'blood-glucose-monitor-kit',
    description:
      'Complete blood glucose monitoring starter kit with glucometer, 25 test strips, 25 lancets and a lancing device. Fast five-second results and 500-reading memory with averages. Strip ejection button avoids blood contact.',
    brand: 'Accu-Chek Active',
    category: MEDICINE_CATEGORIES.DIAGNOSTICS,
    price: 1299,
    mrp: 1649,
    stock: 55,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.KIT,
    strength: '10–600 mg/dL',
    packSize: '1 Kit',
    isActive: true,
  },
  {
    name: 'Blood Glucose Test Strips (50)',
    slug: 'blood-glucose-test-strips-50',
    description:
      'Refill pack of 50 test strips compatible with Accu-Chek Active glucometers. Requires only 1–2 µl of blood. Store in the original vial with the cap tightly closed — strips are sensitive to humidity.',
    brand: 'Accu-Chek Active',
    category: MEDICINE_CATEGORIES.DIAGNOSTICS,
    price: 799,
    mrp: 1050,
    stock: 120,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.KIT,
    strength: '50 strips',
    packSize: '1 Vial',
    isActive: true,
  },
  {
    name: 'Compressor Nebulizer Kit',
    slug: 'compressor-nebulizer-kit',
    description:
      'Compact piston compressor nebulizer for home delivery of asthma, COPD and allergy medications. Includes nebulizer cup, adult and child masks, mouthpiece and air tubing. Low-noise operation under 60 dB.',
    brand: 'Omron NE-C101',
    category: MEDICINE_CATEGORIES.DIAGNOSTICS,
    price: 1850,
    mrp: 2199,
    stock: 18,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.KIT,
    strength: '0.3 ml/min nebulization',
    packSize: '1 Kit',
    isActive: true,
  },
  {
    name: 'Digital Weighing Scale',
    slug: 'digital-weighing-scale',
    description:
      'Sleek tempered-glass digital bathroom scale with 180 kg capacity and 100 g precision. Step-on auto activation, large backlit display and low battery indicator. Essential for home weight management.',
    brand: 'HealthSense',
    category: MEDICINE_CATEGORIES.DIAGNOSTICS,
    price: 1099,
    mrp: 1499,
    stock: 32,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.DEVICE,
    strength: 'Up to 180 kg',
    packSize: '1 Unit',
    isActive: true,
  },

  // ---------------------------------------------------------------------
  // FIRST AID — wound care, dressings, antiseptics
  // ---------------------------------------------------------------------
  {
    name: 'Dettol Antiseptic Liquid 250 ml',
    slug: 'dettol-antiseptic-liquid-250ml',
    description:
      'Trusted antiseptic liquid for cuts, scrapes and bruises, and for personal hygiene use diluted in water. Kills 99.9% of germs and provides effective protection against infection. Not for use in eyes or on sensitive areas undiluted.',
    brand: 'Dettol (Reckitt)',
    category: MEDICINE_CATEGORIES.FIRST_AID,
    price: 148,
    mrp: 175,
    stock: 180,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.CREAM,
    strength: 'Chloroxylenol 4.8%',
    packSize: '250 ml',
    isActive: true,
  },
  {
    name: 'Povidone Iodine 5% Solution 100 ml',
    slug: 'povidone-iodine-5-solution-100ml',
    description:
      'Topical antiseptic solution for pre-operative skin preparation, minor cuts and wound disinfection. Broad-spectrum activity against bacteria, fungi and viruses. Stains skin and fabric temporarily.',
    brand: 'Betadine (Win-Medicare)',
    category: MEDICINE_CATEGORIES.FIRST_AID,
    price: 95,
    mrp: 125,
    stock: 95,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.CREAM,
    strength: 'Povidone-iodine 5%',
    packSize: '100 ml',
    isActive: true,
  },
  {
    name: 'Burnol Burn Relief Cream',
    slug: 'burnol-burn-relief-cream',
    description:
      'Antiseptic cream for first-degree burns, minor scalds and small kitchen burns. Soothes and protects the skin while helping prevent infection. For superficial burns only — seek medical care for deeper or widespread burns.',
    brand: 'Burnol (Dr. Reddy\u2019s)',
    category: MEDICINE_CATEGORIES.FIRST_AID,
    price: 145,
    mrp: 189,
    stock: 4,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.CREAM,
    strength: 'Chlorhexidine + aloe vera',
    packSize: '20 g',
    isActive: true,
  },
  {
    name: 'Volini Pain Relief Gel 50 g',
    slug: 'volini-pain-relief-gel-50g',
    description:
      'Fast-absorbing topical gel for relief from muscular pain, back pain, sprains, strains and joint pain. Combines diclofenac diethylamine with linseed oil and methyl salicylate for a cooling, warming effect.',
    brand: 'Volini (Sun Pharma)',
    category: MEDICINE_CATEGORIES.FIRST_AID,
    price: 162,
    mrp: 198,
    stock: 110,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.GEL,
    strength: 'Diclofenac + MSM',
    packSize: '50 g',
    isActive: true,
  },
  {
    name: 'Band-Aid Fabric Adhesive Bandages (40)',
    slug: 'band-aid-fabric-bandages-40',
    description:
      'Flexible fabric adhesive bandages that stretch, breathe and bend with your skin. Non-stick absorbent pad protects minor cuts and blisters while an air channel helps the wound heal faster. Assorted sizes.',
    brand: 'Band-Aid (Johnson & Johnson)',
    category: MEDICINE_CATEGORIES.FIRST_AID,
    price: 130,
    mrp: 160,
    stock: 240,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.KIT,
    strength: 'Assorted sizes',
    packSize: '40 Strips',
    isActive: true,
  },
  {
    name: 'Sterile Gauze and Bandage Pack',
    slug: 'sterile-gauze-bandage-pack',
    description:
      'Essential wound-dressing bundle with ten 10 × 10 cm sterile gauze pads, two crepe bandages and one roll of micropore tape. Suitable for first-aid kits at home, in the car and at the workplace.',
    brand: 'Datt Mediproducts',
    category: MEDICINE_CATEGORIES.FIRST_AID,
    price: 220,
    mrp: 260,
    stock: 0,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.KIT,
    strength: 'Mixed',
    packSize: '1 Pack',
    isActive: true,
  },
  {
    name: 'ORS Orange Rehydration Powder (5 Sachets)',
    slug: 'ors-orange-rehydration-5-sachets',
    description:
      'WHO-formula oral rehydration salts that quickly replace fluid and electrolytes lost through diarrhoea, vomiting or heat exhaustion. Dissolve one sachet in 200 ml of water and sip over the course of a few hours.',
    brand: 'Electral (FDC)',
    category: MEDICINE_CATEGORIES.FIRST_AID,
    price: 95,
    mrp: 130,
    stock: 200,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.POWDER,
    strength: 'WHO formula',
    packSize: '5 × 21.8 g',
    isActive: true,
  },
  {
    name: 'Cotton Roll 100 g',
    slug: 'cotton-roll-100g',
    description:
      'Absorbent surgical-grade cotton roll for cleaning wounds, applying antiseptics and general first-aid use. Soft, non-sterile, free from impurities. Keep sealed and dry.',
    brand: 'Bengal Surgical',
    category: MEDICINE_CATEGORIES.FIRST_AID,
    price: 72,
    mrp: 95,
    stock: 125,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.KIT,
    strength: '100% cotton',
    packSize: '100 g Roll',
    isActive: true,
  },

  // ---------------------------------------------------------------------
  // BABY CARE — infants and children
  // ---------------------------------------------------------------------
  {
    name: 'P-250 Paracetamol Syrup 60 ml',
    slug: 'p-250-paracetamol-syrup-60ml',
    description:
      'Paracetamol oral suspension for fever and mild pain in infants and children. Pleasant orange flavour, sugar-free. Dose is based on weight — follow the dosing chart on the label or your paediatrician\u2019s advice.',
    brand: 'P-250 (Micro Labs)',
    category: MEDICINE_CATEGORIES.BABY_CARE,
    price: 42,
    mrp: 55,
    stock: 148,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.SYRUP,
    strength: '250 mg / 5 ml',
    packSize: '60 ml Bottle',
    isActive: true,
  },
  {
    name: 'Nasivion Saline Baby Nasal Drops',
    slug: 'nasivion-saline-baby-nasal-drops',
    description:
      'Preservative-free isotonic saline nasal drops that gently loosen mucus and relieve a blocked nose in babies and young children. Safe for daily use from day one. Non-medicated — contains only sterile saline.',
    brand: 'Nasivion (Merck)',
    category: MEDICINE_CATEGORIES.BABY_CARE,
    price: 68,
    mrp: 85,
    stock: 92,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.DROPS,
    strength: '0.9% NaCl',
    packSize: '10 ml',
    isActive: true,
  },
  {
    name: 'Woodward\u2019s Gripe Water 130 ml',
    slug: 'woodwards-gripe-water-130ml',
    description:
      'Classic herbal remedy that provides gentle relief from colic, hiccups and stomach discomfort in babies. Contains dill oil and sodium bicarbonate. Alcohol-free formulation.',
    brand: 'Woodward\u2019s (Procter & Gamble)',
    category: MEDICINE_CATEGORIES.BABY_CARE,
    price: 110,
    mrp: 140,
    stock: 60,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.SYRUP,
    strength: 'Dill oil + NaHCO₃',
    packSize: '130 ml',
    isActive: true,
  },
  {
    name: 'Himalaya Baby Lotion 200 ml',
    slug: 'himalaya-baby-lotion-200ml',
    description:
      'Light, non-greasy baby moisturiser with olive oil and country mallow. Nourishes delicate skin, retains moisture and prevents dryness. Dermatologically tested, hypoallergenic and free from parabens and synthetic dyes.',
    brand: 'Himalaya Baby Care',
    category: MEDICINE_CATEGORIES.BABY_CARE,
    price: 185,
    mrp: 215,
    stock: 110,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.CREAM,
    strength: 'Olive oil + mallow',
    packSize: '200 ml',
    isActive: true,
  },
  {
    name: 'Sebamed Baby Diaper Rash Cream 100 ml',
    slug: 'sebamed-diaper-rash-cream-100ml',
    description:
      'pH 5.5 diaper rash protection cream with panthenol, titanium dioxide and allantoin that soothes irritated skin, forms a breathable barrier and helps the skin recover. Clinically tested on newborn skin.',
    brand: 'Sebamed',
    category: MEDICINE_CATEGORIES.BABY_CARE,
    price: 495,
    mrp: 625,
    stock: 38,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.CREAM,
    strength: 'Panthenol + allantoin',
    packSize: '100 ml',
    isActive: true,
  },
  {
    name: 'Johnson\u2019s Baby Oil 200 ml',
    slug: 'johnsons-baby-oil-200ml',
    description:
      'Clinically proven mild baby massage oil enriched with vitamin E. Locks in up to ten times more moisture on wet skin than a regular lotion and is gentle enough for newborns. Free from parabens, phthalates and dyes.',
    brand: 'Johnson\u2019s Baby',
    category: MEDICINE_CATEGORIES.BABY_CARE,
    price: 240,
    mrp: 285,
    stock: 85,
    requiresPrescription: false,
    dosageForm: DOSAGE_FORMS.OINTMENT,
    strength: 'Mineral oil + vitamin E',
    packSize: '200 ml',
    isActive: true,
  },
];

/*
 * Product photos.
 *
 * Every photo is from Unsplash (free for commercial use under the Unsplash
 * licence) and was checked by eye to show what it claims. Copies of those
 * verified photos are served locally from /images/medicines/ in both
 * storefronts so external CDN timeouts or network blocks never hide them. A
 * medicine only gets a photo that genuinely fits its form: blister packs and
 * loose tablets for tablets, capsules for capsules, a supplement scoop for
 * protein powder and a blood pressure cuff for the monitor. Everything else
 * (creams, syrups, kits, devices, drops) keeps the illustrated product tile.
 */
const photo = (id) => `/images/medicines/${id}.jpg`;

const TABLET_PHOTOS = [
  photo('photo-1584308666744-24d5c474f2ae'), // blister strips on blue
  photo('photo-1631549916768-4119b2e5f926'), // assorted blister packs
  photo('photo-1550572017-edd951b55104'), // single blister strip
  photo('photo-1471864190281-a93a3070b6de'), // loose tablets and capsules
];

const CAPSULE_PHOTOS = [
  photo('photo-1587854692152-cbe660dbde88'), // capsules spilling from a bottle
  photo('photo-1471864190281-a93a3070b6de'), // loose tablets and capsules
];

const PROTEIN_POWDER_PHOTO = photo('photo-1593095948071-474c5cc2989d');
const BLOOD_PRESSURE_PHOTO = photo('photo-1631815587646-b85a1bb027e1');

/** A stable pick from a list, so a medicine keeps its photo across seeds. */
function pick(list, key) {
  let hash = 0;
  for (const char of key) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return list[hash % list.length];
}

/** The product photo of a catalogue entry, or undefined when none fits. */
export function productPhotoFor(medicine) {
  if (medicine.dosageForm === DOSAGE_FORMS.TABLET) {
    return pick(TABLET_PHOTOS, medicine.slug);
  }

  if (medicine.dosageForm === DOSAGE_FORMS.CAPSULE) {
    return pick(CAPSULE_PHOTOS, medicine.slug);
  }

  if (medicine.dosageForm === DOSAGE_FORMS.POWDER && medicine.slug.includes('protein')) {
    return PROTEIN_POWDER_PHOTO;
  }

  if (medicine.dosageForm === DOSAGE_FORMS.DEVICE && medicine.slug.includes('blood-pressure')) {
    return BLOOD_PRESSURE_PHOTO;
  }

  return undefined;
}

/** The catalogue with its product photos. */
export const SEED_MEDICINES = CATALOGUE.map((medicine) => {
  const imageUrl = productPhotoFor(medicine);
  return imageUrl ? { ...medicine, imageUrl } : medicine;
});
