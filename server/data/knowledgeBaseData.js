/**
 * WellSync Curated Clinical & Public Health Knowledge Base
 * 
 * Trustworthy nutrition, dietary, and food safety reference documents
 * curated from official public health and research institutions:
 * - USDA Dietary Guidelines for Americans (2020-2025)
 * - ICMR - National Institute of Nutrition (NIN) Dietary Guidelines for Indians (2024)
 * - World Health Organization (WHO) Healthy Diet Guidelines
 * - U.S. Food and Drug Administration (FDA) & USDA FSIS Safe Food Handling
 * - Harvard T.H. Chan School of Public Health
 */

const curatedKnowledgeBase = [
  {
    documentId: 'kb-nutrition-fundamentals',
    title: 'Fundamentals of Human Nutrition and Energy Balance',
    category: 'general_nutrition',
    documentType: 'curated_reference',
    sourceTitle: 'Dietary Guidelines for Americans 2020-2025 (USDA / HHS)',
    sourceUrl: 'https://www.dietaryguidelines.gov/resources/2020-2025-dietary-guidelines-online-materials',
    publishedDate: '2020-12-29',
    tags: ['energy balance', 'calories', 'metabolism', 'hydration', 'nutrient density'],
    content: `Human nutrition is founded on the concept of energy balance and nutrient density. Energy balance represents the equilibrium between total calories consumed through food and beverages and total calories expended through basal metabolic rate (BMR), thermic effect of food (TEF), and physical activity.

Nutrient-dense foods provide vitamins, minerals, and other health-promoting components with relatively little added sugars, saturated fats, and sodium. Consuming primarily nutrient-dense options supports long-term metabolic health, healthy weight management, and reduced risk of chronic diseases such as type 2 diabetes, cardiovascular disease, and hypertension.

Daily caloric requirements vary based on biological sex, age, height, weight, and activity level. Typical sedentary to moderately active adult males require approximately 2,200 to 2,800 kcal daily, whereas adult females require 1,600 to 2,200 kcal daily. When planning meals, energy density must be considered: whole vegetables, fruits, and broth-based preparations have low caloric density and high satiety, whereas refined fats, sugars, and processed foods are calorically concentrated.

Adequate hydration is a cornerstone of nutritional health. Water participates in cellular respiration, nutrient transport, thermoregulation, and joint lubrication. The National Academies of Sciences, Engineering, and Medicine recommend an adequate daily fluid intake of approximately 3.7 liters (125 ounces) for adult men and 2.7 liters (91 ounces) for adult women, including fluid from both water, other beverages, and moisture in whole foods.`
  },
  {
    documentId: 'kb-macronutrients-protein',
    title: 'Protein Requirements, Biological Value, and Sources',
    category: 'macronutrients',
    documentType: 'curated_reference',
    sourceTitle: 'ICMR-NIN Dietary Guidelines for Indians (2024) & USDA FoodData Central',
    sourceUrl: 'https://www.nin.res.in/dietaryguidelines/',
    publishedDate: '2024-05-08',
    tags: ['protein', 'amino acids', 'PDCAAS', 'legumes', 'dairy', 'eggs', 'muscle mass'],
    content: `Dietary protein provides the essential amino acids required for cellular repair, enzyme synthesis, hormone production, and preservation of skeletal muscle mass. The recommended dietary allowance (RDA) for healthy sedentary adults is a baseline of 0.8 grams of high-quality protein per kilogram of body weight per day. Active individuals, resistance trainers, and older adults generally benefit from higher intakes ranging from 1.2 to 2.0 grams per kilogram per day to prevent sarcopenia and optimize muscular recovery.

Proteins are evaluated by biological value and the Protein Digestibility-Corrected Amino Acid Score (PDCAAS). Complete proteins contain all nine essential amino acids in adequate proportions. High biological value sources include eggs (PDCAAS 1.0), milk and fermented curd/yogurt (PDCAAS 1.0), whey, poultry, fish, and isolated soy protein.

For vegetarian and plant-forward diets, complementary protein pairing is essential. While individual legumes (such as chickpeas, lentils, and kidney beans) are rich in lysine but relatively limited in methionine, whole grains (such as brown rice, wheat, and millets) are rich in methionine and cysteine. Consuming a diverse combination of pulses, dairy, nuts, seeds, and whole grains across the day satisfies all essential amino acid needs without requiring identical combinations in each individual meal.`
  },
  {
    documentId: 'kb-macronutrients-carbs-fiber',
    title: 'Carbohydrates, Dietary Fiber, and Glycemic Management',
    category: 'macronutrients',
    documentType: 'curated_reference',
    sourceTitle: 'World Health Organization (WHO) Carbohydrate and Fiber Intake Guidelines',
    sourceUrl: 'https://www.who.int/news/item/17-07-2023-who-updates-guidelines-on-fats-and-carbohydrates',
    publishedDate: '2023-07-17',
    tags: ['carbohydrates', 'dietary fiber', 'glycemic index', 'whole grains', 'gut microbiome'],
    content: `Carbohydrates serve as the primary metabolic fuel for the human brain, central nervous system, and muscular exertion. Nutritional science differentiates between complex, intact carbohydrates and refined, free sugars. The World Health Organization recommends that carbohydrates comprise 45% to 65% of total daily energy intake, predominantly derived from whole grains, legumes, pulses, root vegetables, and whole fresh fruits.

Dietary fiber consists of non-digestible plant carbohydrates that confer profound metabolic benefits. Soluble fiber (found in oats, barley, psyllium, beans, and apples) dissolves in water to form a gel-like substance, slowing gastric emptying, stabilizing postprandial blood glucose spikes, and binding intestinal bile acids to lower LDL cholesterol. Insoluble fiber (abundant in wheat bran, whole grains, and cruciferous vegetables) adds stool bulk and accelerates intestinal transit.

Adults should target a minimum of 25 to 35 grams of total dietary fiber per day. Free sugars and refined grains produce rapid spikes in insulin and blood glucose, contributing over time to visceral adiposity, hyperinsulinemia, and insulin resistance. Replacing polished white rice and refined white flour with whole millets (ragi, bajra, jowar), brown rice, steel-cut oats, and whole-wheat roti significantly improves glycemic control and supports gut microbiome biodiversity.`
  },
  {
    documentId: 'kb-macronutrients-lipids',
    title: 'Dietary Fats, Fatty Acid Profiles, and Cardiovascular Health',
    category: 'macronutrients',
    documentType: 'curated_reference',
    sourceTitle: 'American Heart Association Dietary Fats and Cardiovascular Disease Advisory',
    sourceUrl: 'https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/fats/dietary-fats',
    publishedDate: '2023-11-01',
    tags: ['healthy fats', 'omega-3', 'monounsaturated', 'cholesterol', 'olive oil', 'nuts'],
    content: `Dietary lipids are vital for the absorption of fat-soluble vitamins (A, D, E, and K), steroid hormone synthesis, cellular membrane integrity, and thermal insulation. Healthy adults should obtain approximately 20% to 35% of daily calories from dietary fats, with strict prioritization of unsaturated fatty acids over saturated and trans fatty acids.

Monounsaturated fatty acids (MUFAs), abundant in extra virgin olive oil, mustard oil, avocados, groundnuts (peanuts), and almonds, help lower low-density lipoprotein (LDL) cholesterol while maintaining protective high-density lipoprotein (HDL) cholesterol levels.

Polyunsaturated fatty acids (PUFAs) include essential omega-3 and omega-6 fatty acids. Omega-3 fatty acids—specifically eicosapentaenoic acid (EPA) and docosahexaenoic acid (DHA) found in fatty fish like salmon, mackerel, and sardines, as well as alpha-linolenic acid (ALA) in walnuts, flaxseeds, and chia seeds—exert potent anti-inflammatory, anti-thrombotic, and triglyceride-lowering actions. Saturated fats (found in fatty cuts of meat, palm oil, butter, and ghee) should be restricted to under 7% to 10% of total caloric intake, and industrial trans fatty acids should be eliminated entirely.`
  },
  {
    documentId: 'kb-plate-balance-portions',
    title: 'The Balanced Plate Model and Portion Estimation',
    category: 'portions_and_balance',
    documentType: 'curated_reference',
    sourceTitle: 'Harvard T.H. Chan School of Public Health - The Healthy Eating Plate',
    sourceUrl: 'https://www.hsph.harvard.edu/nutritionsource/healthy-eating-plate/',
    publishedDate: '2021-09-15',
    tags: ['plate model', 'portion control', 'meal balance', 'vegetables', 'satiety'],
    content: `The Balanced Plate Method provides an intuitive visual guide for constructing nutrient-dense meals without requiring tedious calorie counting or gram-scale measurements. A standard 9-inch dinner plate is partitioned into three key functional sections:

1. Half the plate (50%) should be composed of colorful, non-starchy vegetables and whole fruits. Prioritize deep leafy greens (spinach, methi, kale), cruciferous vegetables (broccoli, cauliflower, cabbage), bell peppers, carrots, and tomatoes. These foods deliver rich concentrations of micronutrients, antioxidants, and dietary fiber with minimal caloric load.

2. One-quarter of the plate (25%) should consist of whole intact grains or complex starchy tubers. Recommended choices include brown or parboiled rice, quinoa, whole-wheat roti, millets (foxtail, ragi, bajra), and sweet potatoes. Intact grains sustain prolonged energy release and prevent sluggishness after eating.

3. One-quarter of the plate (25%) is reserved for lean proteins. Choices include lentils, dal, edamame, paneer, tofu, skinless poultry, eggs, and wild-caught fish.

For quick portion estimation using the human hand:
- Palm size: approximately 3 to 4 ounces of cooked lean protein or paneer.
- Cupped fist: approximately 1 cup of whole grains, cooked pulses, or fresh fruit.
- Two open cupped hands: one generous serving of non-starchy green salad or steamed vegetables.
- Thumb tip: approximately 1 teaspoon to 1 tablespoon of healthy oils, nut butter, or ghee.`
  },
  {
    documentId: 'kb-vegetarian-nutrition',
    title: 'Vegetarian and Plant-Forward Micronutrient Optimization',
    category: 'dietary_patterns',
    documentType: 'curated_reference',
    sourceTitle: 'Academy of Nutrition and Dietetics Position on Vegetarian Diets',
    sourceUrl: 'https://www.eatright.org/food/nutrition/vegetarian-and-special-diets',
    publishedDate: '2022-04-12',
    tags: ['vegetarian', 'plant-based', 'vitamin B12', 'iron absorption', 'calcium', 'zinc'],
    content: `Well-planned vegetarian and plant-forward dietary patterns provide substantial health benefits, including lower risk of coronary heart disease, hypertension, type 2 diabetes, and certain cancers. However, vegetarian individuals must mindfully address specific micronutrients: Vitamin B12, iron, zinc, calcium, and vitamin D.

Vitamin B12 (cobalamin) is synthesized exclusively by microorganisms and is not naturally present in plant foods. Lacto-ovo vegetarians obtain modest amounts from milk, yogurt, paneer, and eggs, but strict vegans and long-term vegetarians must consume B12-fortified foods or an oral cyanocobalamin / methylcobalamin supplement to prevent megaloblastic anemia and peripheral neuropathy.

Non-heme iron present in plant foods (spinach, lentils, beans, sesame seeds, and fortified cereals) has lower bioavailability than heme iron found in animal flesh. Iron absorption is significantly enhanced by co-ingesting ascorbic acid (Vitamin C)—such as squeezing fresh lemon juice over cooked dal or adding bell peppers and tomatoes to bean curries. Conversely, polyphenols and tannins in tea and coffee inhibit iron absorption; avoid drinking black tea or coffee immediately with meals.

Phytic acid in unsoaked pulses and grains can bind zinc and calcium. Traditional culinary practices such as soaking lentils overnight, sprouting seeds, and fermenting batters (such as idli and dosa) degrade phytates by up to 50%, dramatically increasing mineral bioavailability.`
  },
  {
    documentId: 'kb-food-safety-storage',
    title: 'Safe Food Storage, Cooking Temperatures, and Meal Prep Hygiene',
    category: 'food_safety_storage',
    documentType: 'curated_reference',
    sourceTitle: 'FDA Center for Food Safety and Applied Nutrition & USDA FSIS',
    sourceUrl: 'https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling',
    publishedDate: '2023-03-20',
    tags: ['food safety', 'storage', 'danger zone', 'refrigeration', 'meal prep', 'cross contamination'],
    content: `Safe food handling and proper temperature control protect households from pathogenic foodborne illnesses caused by Salmonella, Listeria monocytogenes, Campylobacter, and Staphylococcus aureus.

The Temperature Danger Zone lies between 4°C and 60°C (40°F and 140°F). In this temperature window, bacteria can double in population every 20 minutes. Perishable foods, cooked meals, opened dairy, and chopped meats must never remain in the danger zone for more than 2 hours (or 1 hour if the ambient room temperature exceeds 32°C / 90°F).

Refrigerators must be calibrated and maintained at or below 4°C (40°F), and freezers at -18°C (0°F) or colder. For batch meal prep:
1. Divide large batches of hot soups, curries, or stews into shallow, airtight containers (less than 2 inches deep) before refrigerating to allow rapid, even cooling.
2. Cooked leftovers stored under proper refrigeration (4°C) should be consumed within 3 to 4 days. Cooked poultry and seafood are safest when eaten within 2 to 3 days.
3. When reheating cooked leftovers, heat thoroughly until an internal temperature of 74°C (165°F) is reached throughout the dish.

To prevent cross-contamination:
- Dedicate separate cutting boards for raw meats/poultry and fresh produce/ready-to-eat foods.
- Wash cutting boards, knives, and countertops thoroughly with hot soapy water after contact with raw protein.
- Store raw poultry and meat on the bottom shelf of the refrigerator in sealed containers to prevent drips onto cooked foods.`
  },
  {
    documentId: 'kb-grocery-budgeting-pantry',
    title: 'Cost-Effective Grocery Planning and Pantry Optimization',
    category: 'grocery_budgeting',
    documentType: 'curated_reference',
    sourceTitle: 'USDA Thrifty Food Plan & Food and Agriculture Organization (FAO)',
    sourceUrl: 'https://www.fns.usda.gov/cnpp/thrifty-food-plan',
    publishedDate: '2021-08-16',
    tags: ['grocery budgeting', 'pantry staples', 'food waste', 'bulk purchasing', 'seasonal produce'],
    content: `Nutritious, high-quality eating does not require premium retail prices. Strategic grocery planning and structured pantry management dramatically reduce food expenses while maximizing dietary variety and nutrient density.

1. Foundation Pantry Staples: Stock non-perishable whole foods with long shelf-lives. Whole legumes (chickpeas, rajma, mung dal, masoor dal), intact grains (brown rice, rolled oats, pearl millets), canned or dried tomatoes, cold-pressed oils, and basic spices (turmeric, cumin, coriander, black pepper) provide versatile, nutrient-dense foundations for dozens of distinct meals at minimal cost per serving.

2. Seasonal and Regional Purchasing: Locally produced and in-season fruits and vegetables offer superior flavor, peak vitamin concentrations, and significantly lower transport costs than off-season imports. During harvest gluts, buying extra greens, carrots, and peppers to chop and freeze extends pantry utility.

3. Meal Plan Alignment: Constructing a weekly meal plan directly from existing pantry inventory prevents impulse purchases and duplicate buying. Prioritize perishable items nearing the end of their shelf-life before purchasing new supplies.

4. Minimizing Food Waste: Nearly 30% of household food waste stems from over-purchasing fresh produce. Store leafy greens with a dry cloth or paper towel in sealed containers to absorb excess moisture, freeze ripe bananas for smoothies, and convert vegetable trimmings and stems into aromatic stocks for soups and gravies.`
  },
  {
    documentId: 'kb-healthy-eating-habits',
    title: 'Evidence-Based Daily Eating Habits and Chrono-Nutrition',
    category: 'healthy_habits',
    documentType: 'curated_reference',
    sourceTitle: 'World Health Organization (WHO) & American Heart Association (AHA)',
    sourceUrl: 'https://www.who.int/initiatives/behealthy/healthy-diet',
    publishedDate: '2023-05-10',
    tags: ['eating habits', 'mindful eating', 'sodium reduction', 'meal timing', 'ultra-processed foods'],
    content: `Long-term metabolic well-being depends on sustained daily behavioral habits and the timing of food intake relative to the body's internal circadian rhythms (chrono-nutrition).

1. Limiting Ultra-Processed Foods and Added Sugars: Ultra-processed foods (formulated with industrial emulsifiers, artificial flavors, hydrogenated oils, and high-fructose syrups) disrupt hormonal satiety cues and gut permeability. Dietary guidelines advise capping added sugars to under 10% (ideally under 5%) of total daily energy intake—less than 25 to 30 grams per day for adults.

2. Sodium Management: Excess dietary sodium is a leading contributor to arterial stiffness and hypertension. The WHO recommends keeping sodium intake below 2,000 milligrams daily (equivalent to approximately 5 grams or 1 teaspoon of table salt). Flavor meals generously with fresh herbs (cilantro, basil, mint), citrus juice, garlic, ginger, and aromatic spices rather than excess salt.

3. Chrono-Nutrition and Meal Timing: Insulin sensitivity and metabolic efficiency are highest during the active morning and daytime hours, tapering in the evening. Consuming the majority of calories during daylight hours, having a lighter evening meal, and maintaining an overnight digestive rest of 10 to 12 hours between dinner and breakfast supports healthy lipid profiles and stable fasting blood glucose.

4. Mindful Eating Practices: Eating meals without digital screens or high-stress distractions fosters conscious interoceptive awareness of hunger and fullness cues. Chewing food thoroughly and pacing meals over 20 minutes gives gut-derived satiety hormones (such as peptide YY and cholecystokinin) time to signal fullness to the hypothalamus, naturally preventing overeating.`
  },
  {
    documentId: 'kb-staple-grains-composition',
    title: 'Nutritional Composition of Staple Grains, Rice, and Cereals',
    category: 'macronutrients',
    documentType: 'curated_reference',
    sourceTitle: 'USDA FoodData Central & ICMR-NIN Indian Food Composition Tables (IFCT 2024)',
    sourceUrl: 'https://fdc.nal.usda.gov/',
    publishedDate: '2024-03-15',
    tags: ['rice', 'brown rice', 'white rice', 'grains', 'fat in rice', 'lipids in cereals', 'macronutrients', 'carbohydrates', 'cereals'],
    content: `Cereal grains form the dietary staple and caloric bedrock for over half of the global population. Nutritional evaluation reveals distinct macronutrient, lipid, and micronutrient profiles among whole versus refined grains.

Rice (Oryza sativa) is inherently a very low-fat, high-carbohydrate cereal:
1. Fat Content of Rice:
- Cooked white rice contains approximately 0.3 to 0.4 grams of total fat per 100 grams (less than 1% of total weight). In dry, uncooked white rice, the fat content is approximately 0.6 grams per 100 grams.
- Cooked brown rice retains the outer bran and germ layer and contains approximately 0.8 to 0.9 grams of fat per 100 grams (about 2.8 grams per 100 grams in dry brown rice).
- Fatty Acid Profile: The lipid fraction in rice consists predominantly of heart-healthy unsaturated fatty acids: approximately 38% monounsaturated fatty acids (principally oleic acid) and 35% polyunsaturated fatty acids (linoleic acid / omega-6), with saturated fat comprising less than 20% of the total lipid fraction. Rice is naturally 100% cholesterol-free.
- Milling and Polishing: The process of milling brown rice into white rice strips away the lipid-rich germ and aleurone layer, reducing fat and vitamin E content while extending storage shelf life by preventing lipid oxidation and rancidity.

2. Carbohydrate and Caloric Profile:
- Cooked rice delivers approximately 28 to 30 grams of complex carbohydrates and 130 kcal per 100 grams, with modest protein (2.4 to 2.7 grams per 100 grams) and low dietary fiber in polished white rice (0.4 grams) versus brown rice (1.8 grams).

3. Comparison with Other Staple Grains:
- Whole rolled oats contain significantly higher fat (approximately 6.9 grams per 100 grams dry) due to lipid distribution throughout the endosperm.
- Whole wheat flour contains approximately 1.5 to 2.0 grams of fat per 100 grams dry.
- Millets (such as pearl millet/bajra and foxtail millet) contain moderate fat (3.5 to 5.0 grams per 100 grams dry), predominantly in the form of polyunsaturated fatty acids.`
  }
];

module.exports = curatedKnowledgeBase;
