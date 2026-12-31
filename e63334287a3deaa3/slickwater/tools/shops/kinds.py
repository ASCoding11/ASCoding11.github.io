"""What a place in the open data is, as one of our kinds of shop, and which of the game's shop looks (js/city/shopfront.js, KINDS) each kind has.

K: kind = look : words in Overture's categories : cuisines in the restaurant list : 0 on the street, 1 as often as not one flight up, 2 upstairs unless nothing else is there"""
import re
K = {}
for l in '''
deli = deli : delicatessen kosher_restaurant : Jewish/Kosher Sandwiches/Salads/Mixed_Buffet : 0
bodega = deli : convenience_store grocery_store kiosk : Bottled_Beverages : 0
pizza = pizza : pizza_restaurant : Pizza : 0
coffee = cafe : coffee_shop cafe coffee_roastery tea_room internet_cafe : Coffee/Tea : 0
diner = diner : diner breakfast_and_brunch_restaurant cafeteria : Pancakes/Waffles : 0
bakery = bakery : bakery cupcake_shop patisserie_cake_shop : Bakery_Products/Desserts : 0
bagel = bakery : bagel_shop : Bagels/Pretzels : 0
donut = bakery : donut_shop : Donuts : 0
bar = bar : bar cocktail_bar lounge hotel_bar speakeasy dance_club whiskey_bar champagne_bar : : 0
pub = bar : pub gastropub irish_pub beer_bar sports_bar gay_bar bar_and_grill_restaurant brewery dive_bar beer_garden : Irish English : 0
wine = bar : wine_bar : Tapas : 0
club = bar : music_venue jazz_and_blues_venue adult_entertainment_venue nightlife_venue : : 0
american = rest : restaurant american_restaurant new_american_restaurant gastropub southern_restaurant : American New_American Continental Fusion Californian Australian Soul_Food Other Scandinavian Cajun Southwestern : 0
burger = fast : burger_restaurant fast_food_restaurant : Hamburgers : 0
chicken = fast : chicken_restaurant chicken_wings_restaurant : Chicken : 0
hotdog = fast : hot_dog_restaurant : Hotdogs Hotdogs/Pretzels : 0
sandwich = fast : sandwich_shop cheesesteak_restaurant : Sandwiches : 0
salad = fast : salad_bar health_food_restaurant : Salads Soups/Salads/Sandwiches : 0
soup = fast : soup_restaurant : Soups : 0
halal = fast : halal_restaurant falafel_restaurant : : 0
steak = rest : steakhouse : Steakhouse : 0
bbq = rest : barbecue_restaurant smokehouse : Barbecue : 0
italian = rest : italian_restaurant : Italian : 0
french = rest : french_restaurant bistro brasserie : French New_French Haute_Cuisine Basque : 0
seafood = rest : seafood_restaurant : Seafood : 0
sushi = sushi : sushi_restaurant japanese_restaurant : Japanese : 0
ramen = sushi : ramen_restaurant noodles_restaurant : : 0
chinese = chinese : chinese_restaurant dim_sum_restaurant asian_restaurant asian_fusion_restaurant pan_asian_restaurant cantonese_restaurant szechuan_restaurant : Chinese Asian/Asian_Fusion Chinese/Japanese Chinese/Cuban : 0
korean = korean : korean_restaurant korean_barbecue_restaurant : Korean : 0
viet = chinese : vietnamese_restaurant : Southeast_Asian Indonesian : 0
thai = rest : thai_restaurant malaysian_restaurant indonesian_restaurant filipino_restaurant : Thai Filipino : 0
indian = rest : indian_restaurant pakistani_restaurant bangladeshi_restaurant himalayan_nepalese_restaurant : Indian Pakistani Bangladeshi : 0
mexican = fast : mexican_restaurant taco_restaurant tex_mex_restaurant texmex_restaurant burrito_restaurant : Mexican Tex-Mex : 0
latin = rest : latin_american_restaurant cuban_restaurant caribbean_restaurant spanish_restaurant dominican_restaurant puerto_rican_restaurant colombian_restaurant brazilian_restaurant venezuelan_restaurant argentine_restaurant tapas_bar : Latin_American Spanish Caribbean Brazilian Portuguese Chilean : 0
peruvian = rest : peruvian_restaurant : Peruvian : 0
greek = rest : greek_restaurant mediterranean_restaurant : Greek Mediterranean : 0
mideast = rest : middle_eastern_restaurant turkish_restaurant lebanese_restaurant israeli_restaurant moroccan_restaurant persian_restaurant : Middle_Eastern Turkish Moroccan Lebanese Egyptian Armenian Afghan Iranian : 0
african = rest : african_restaurant ethiopian_restaurant : African Ethiopian : 0
german = rest : german_restaurant : German : 0
eastern = rest : russian_restaurant polish_restaurant ukrainian_restaurant eastern_european_restaurant : Eastern_European Russian Polish Czech : 0
vegan = rest : vegetarian_restaurant vegan_restaurant : Vegan Vegetarian : 0
hawaiian = fast : poke_restaurant hawaiian_restaurant : Hawaiian Polynesian : 0
juice = juice : smoothie_juice_bar : Juice,_Smoothies,_Fruit_Salads : 0
bubbletea = sweets : bubble_tea_shop : : 0
frozen = sweets : ice_cream_shop frozen_yogurt_shop dessert_shop gelato_shop : Frozen_Desserts : 0
candy = sweets : candy_store chocolatier : Nuts/Confectionary : 0
gourmet = gourmet : specialty_grocery_store cheese_shop imported_food_store : : 0
healthfood = gourmet : health_food_store organic_grocery_store : : 0
butcher = butcher : butcher_shop : : 0
fish = fish : seafood_market fish_market : : 0
produce = produce : produce_store fruits_and_vegetables_store : Fruits/Vegetables : 0
supermarket = super : supermarket : : 0
liquor = liquor : liquor_store wine_store beer_wine_spirits_store : : 0
pharmacy = pharmacy : pharmacy drugstore : : 0
vitamins = pharmacy : vitamins_and_supplements_store vitamin_and_supplement_store : : 0
bank = bank : bank bank_or_credit_union credit_union : : 0
checks = bank : check_cashing_payday_loans : : 0
pawn = phone : pawn_shop : : 0
nails = nails : nail_salon : : 1
hair = hair : hair_salon beauty_salon hair_stylist blow_dry_bar : : 1
barber = barber : barber mens_grooming : : 0
spa = spa : spa skin_care_and_makeup waxing hair_removal eyelash_service tanning_salon medical_spa day_spa : : 2
massage = spa : massage_therapy massage reflexology : : 2
tattoo = tattoo : tattoo_and_piercing : : 1
laundry = laundry : laundromat laundry_service : : 0
cleaner = cleaner : dry_cleaning : : 0
tailor = tailor : tailor sewing_and_alterations clothing_alterations : : 0
shoerepair = tailor : shoe_repair : : 0
florist = florist : florist nursery_and_gardening_store : : 0
hardware = hardware : hardware_store building_supply_store paint_store home_improvement_store : : 0
locksmith = hardware : key_and_locksmith : : 2
phone = phone : mobile_phone_store mobile_phone_repair telecommunications_service : : 0
electronics = electronics : electronics_store computer_store audio_visual_equipment_store video_game_store : : 0
photo = electronics : camera_and_photography_store : : 0
appliance = furniture : appliance_store : : 0
clothes = clothes : clothing_store t_shirt_store sportswear_store lingerie_store department_store denim_clothing_store : : 0
boutique = boutique : womens_clothing_store fashion_boutique designer_clothing fashion_accessories_store : : 0
menswear = boutique : mens_clothing_store formal_wear_store suit_store : : 0
kids = clothes : childrens_clothing_store baby_gear_and_furniture : : 0
vintage = vintage : second_hand_store vintage_clothing_store consignment_store : : 0
thrift = vintage : thrift_store : : 0
shoes = shoes : shoe_store sneaker_store : : 0
leather = leather : leather_goods_store handbag_store : : 0
luggage = leather : luggage_store : : 0
hats = boutique : hat_store : : 0
bridal = boutique : bridal_shop : : 1
costume = clothes : costume_store : : 0
fabric = fabric : fabric_store fabric_wholesaler : : 0
trims = fabric : sewing_supply_store arts_crafts_and_hobby_store knitting_supply_store : : 0
wholesale = wholesale : wholesaler importer import_export_service exporter wholesale_store : : 0
wigs = wholesale : wig_store beauty_supply_store beauty_product_supplier : : 0
jewelry = jewelry : jewelry_store diamond_dealer jeweler : : 0
watches = jewelry : watch_store : : 0
optician = optician : eyewear_store optometry optician : : 0
cosmetics = cosmetics : cosmetics_and_fragrance_store perfume_store skin_care_store : : 0
books = books : bookstore comic_books_store newspaper_and_magazines_store : : 0
records = music : music_store record_store vinyl_record_store : : 0
music = music : musical_instrument_store : : 0
toys = toys : toy_store toys_store game_store hobby_shop : : 0
souvenir = souvenir : souvenir_shop gift_shop : : 0
gift = books : flowers_and_gifts_store stationery_store card_and_stationery_store : : 0
furniture = furniture : furniture_store mattress_store rug_store window_treatment_store : : 0
home = furniture : home_decor_store kitchen_and_bath bedding_and_bath_store home_goods_store : : 0
kitchenware = supply : kitchen_supply_store : : 0
restaurantsupply = supply : restaurant_equipment_and_supply : : 0
lighting = lighting : lighting_store : : 0
antiques = antiques : antique_store auction_house : : 0
art = books : art_supply_store : : 0
frames = books : framing_store : : 0
gallery = gallery : art_gallery : : 0
sports = sports : sporting_goods_store golf_equipment_store surf_shop skate_shop : : 0
bikes = sports : bicycle_store bike_rental bike_repair_maintenance : : 0
gym = gym : gym boxing_gym cycling_classes : : 1
yoga = gym : yoga_studio pilates_studio fitness_trainer : : 2
dance = gym : dance_studio : : 2
martial = gym : martial_arts_club : : 2
pets = pets : pet_store pet_groomer pet_boarding dog_walker : : 0
vet = clinic : veterinarian animal_hospital : : 0
clinic = clinic : dental_clinic urgent_care_clinic public_health_clinic emergency_or_urgent_care_facility general_dentistry : : 2
medical = clinic : medical_supply_store : : 0
print = office : printing_service commercial_printer copy_shop : : 1
ship = office : shipping_center courier_and_delivery_service : : 1
post = office : post_office : : 0
travel = office : travel_agent : : 2
realestate = office : real_estate_agent : : 2
smoke = smoke : tobacco_shop smoke_shop cigar_bar vape_store tobacco_and_vape_store : : 0
psychic = tattoo : psychic_advising astrological_advising : : 1
dollar = dollar : discount_store variety_store party_supply_store : : 0
garage = garage : parking_garage parking : : 0
autobody = garage : automotive_repair auto_body_shop tire_dealer_and_repair car_wash : : 0
hotel = hotel : hotel hostel motel : : 0
theatre = theatre : theatre_venue performing_arts_venue : : 0
cinema = theatre : movie_theater : : 0
comedy = bar : comedy_club : : 0
karaoke = bar : karaoke_venue : : 1
arcade = toys : arcade : : 0
school = school : preschool day_care_preschool language_school test_preparation : : 2
church = church : christian_place_of_worship buddhist_place_of_worship : : 2
library = office : library : : 2
funeral = office : funeral_service : : 0
herbs = herbs : herbal_shop acupuncture : : 2
roastmeat = roast : : : 0
cbakery = bakery : : : 0
spices = gourmet : spice_store : : 0
pickles = gourmet : : : 0
butchermarket = butcher : : : 0
flagship = clothes : : : 0
perfume = cosmetics : : : 0
uniform = clothes : uniform_store : : 0
underwear = boutique : : : 0
skate = sports : : : 0
paint = hardware : : : 0
newsagent = deli : : : 0
stationer = books : office_supply_store : : 0
rugs = furniture : carpet_store : : 0
games = toys : : : 0
bookshop = books : : : 0
sneakers = shoes : : : 0
party = dollar : : : 0
office = office : coworking_space shared_office_space : : 2
empty = empty : : : 0
'''.strip().split('\n'):
    k, r = l.split(' = '); look, cat, cui, up = [x.strip() for x in r.split(':')]; K[k] = (look, cat.split(), [c.replace('_', ' ') for c in cui.split()], int(up))
BYCAT = {c: k for k in reversed(K) for c in K[k][1]}; BYCUI = {c: k for k in reversed(K) for c in K[k][2]}
# the most a shop of a kind is wide, in metres, when the front leaves it room (6.5 otherwise)
WIDE = dict(super=26, bank=15, pharmacy=20, hotel=11, garage=7.5, furniture=12, clothes=13, gym=13, theatre=14, rest=9, bar=7.5, diner=11, chinese=8.5, gallery=9, boutique=9.5, school=12, church=12, electronics=9, souvenir=8, office=9, wholesale=7.5, fabric=8, supply=9, lighting=8, sports=10, books=8, empty=7, fast=7.5, korean=8, cafe=7.5, gourmet=9, cosmetics=9, clinic=8)
THIN = dict(pizza=4.2, jewelry=3.4, tailor=3.1, nails=4, barber=3.6, phone=3.6, sweets=3.6, juice=3.4, smoke=3.4, tattoo=3.6)
# what stands in a neighbourhood when nothing is known of a shop: words of names?.txt's areas, or * : kinds
TYPICAL = {
 'ct': 'produce fish roastmeat chinese cbakery herbs jewelry souvenir chinese bubbletea hair gift clinic bank phone viet supermarket cbakery',
 'can': 'jewelry souvenir phone luggage electronics hardware perfume watches chinese souvenir bank', 'li': 'italian italian coffee souvenir cbakery italian bakery pizza gourmet',
 'kt': 'korean korean cosmetics karaoke bakery korean spa bubbletea', 'j47': 'jewelry jewelry jewelry jewelry watches', 'stm': 'ramen tattoo pizza bubbletea records vintage bar sushi souvenir sandwich korean',
 'curry': 'indian indian indian bar spices', 'curryhill': 'indian indian spices sandwich indian coffee', 'flo': 'florist florist florist wholesale florist hotel', 'garment': 'fabric trims fabric deli wholesale pizza parkinglot salad menswear print hats',
 'bow': 'restaurantsupply restaurantsupply lighting bar restaurantsupply hotel empty', 'les': 'leather bar bodega fabric clothes vintage pickles gallery pizza coffee menswear', 'soho': 'boutique boutique gallery shoes furniture clothes cosmetics coffee french boutique',
 'nolita': 'boutique coffee boutique french gift italian', 'vil': 'coffee italian bar vintage books boutique frozen gourmet pizza cleaner records', 'eastv': 'bar bodega ramen vintage coffee tattoo pizza laundry records cleaner eastern', 'meat': 'butchermarket boutique french boutique bar',
 'chelsea': 'gallery coffee gym cleaner bar bodega american', 'tsq': 'souvenir pizza theatre deli american electronics clothes bar diner', 'hk': 'bar bodega thai cleaner pizza diner nails laundry italian', 'mid': 'salad deli bank coffee sandwich pharmacy cleaner salad pub shoes',
 'fifth': 'boutique clothes jewelry souvenir shoes bank cosmetics', 'mad': 'boutique boutique jewelry shoes gallery coffee menswear', 'fidi': 'deli salad bank coffee pharmacy pub sandwich barber', 'nomad': 'wholesale perfume coffee hotel salad rugs wholesale', 'gram': 'bar coffee cleaner italian nails american pharmacy',
 'trib': 'furniture french coffee boutique bar cleaner school', 'ues': 'cleaner nails pharmacy italian bakery hair florist gourmet deli coffee', 'uws': 'bagel pharmacy cleaner chinese nails coffee supermarket books bar', 'har': 'bodega hair chicken barber church laundry latin pharmacy dollar phone', '*': 'deli cleaner nails pizza coffee laundry bodega hair pharmacy'}
TYPICAL['whole'] = 'wholesale perfume wigs watches luggage hats jewelry wholesale wigs perfume coffee'   # Broadway and its side streets, 26th to 30th
TYPICAL['cars'] = 'autobody garage autobody garage autobody gallery bodega'                               # Eleventh Avenue and west of it, 24th to 34th
# streets that are not like the neighbourhood round them, by the name fronts have: the big crosstown streets' discount shops, the avenues' restaurants
STREET = {
 '14st': 'clothes phone shoes pharmacy dollar nails cosmetics electronics sandwich bank luggage barber pizza optician menswear',
 '23st': 'nails phone optician pharmacy bagel hair deli bank cleaner shoes print clothes sandwich barber',
 'lexingtonav': 'shoes salad optician deli menswear pharmacy bank coffee nails jewelry sandwich cleaner florist', '3av': 'furniture bank pharmacy pub salad nails optician deli cleaner coffee bagel',
 '2av': 'pub thai cleaner nails pizza deli chinese laundry italian bagel liquor', 'delanceyst': 'shoes clothes phone chicken pharmacy dollar menswear bodega bank luggage', 'orchardst': 'leather menswear clothes gallery bar vintage leather coffee tailor luggage'}
FOCUS = dict(curryhill={'indian', 'spices'}, curry={'indian'}, whole={'wholesale', 'perfume', 'wigs', 'watches', 'luggage', 'hats', 'jewelry', 'cosmetics'}, cars={'garage', 'autobody'})   # these come first when a building has more names than room
TYPICAL['garment'] = TYPICAL['garment'].replace('parkinglot ', '')
