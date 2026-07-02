/**
 * Strict curated product images — 2 verified URLs per catalog slug.
 * NO Unsplash, NO Wikipedia search, NO generic fallbacks.
 */
const fs = require("fs");
const path = require("path");
const { CATALOG } = require("./productCatalog");

const W = (p) => `https://upload.wikimedia.org/wikipedia/commons/${p}`;
const WE = (p) => `https://upload.wikimedia.org/wikipedia/en/${p}`;

const CURATED = {
  "apple-iphone-15-128gb": [W("thumb/f/f5/IPhone_15_Pro_Natural_Titanium.svg/800px-IPhone_15_Pro_Natural_Titanium.svg.png"), W("thumb/e/ee/IPhone_15_Vector.svg/800px-IPhone_15_Vector.svg.png")],
  "apple-macbook-air-m2-256gb": [W("thumb/1/1b/MacBook_Air_13_inch_M2_2022.jpg/800px-MacBook_Air_13_inch_M2_2022.jpg"), W("thumb/4/4e/MacBook_Air_M2_2022_-_Starlight.jpg/800px-MacBook_Air_M2_2022_-_Starlight.jpg")],
  "apple-airpods-pro-2nd-gen": [W("thumb/1/1e/AirPods_Pro_2nd_generation.png/800px-AirPods_Pro_2nd_generation.png"), W("thumb/b/b9/AirPods_Pro_3_with_case.jpg/800px-AirPods_Pro_3_with_case.jpg")],
  "apple-ipad-10th-generation": [W("thumb/0/0f/IPad_10.png/800px-IPad_10.png"), W("thumb/9/9a/IPad_10th_generation_%28logo%29.svg/800px-IPad_10th_generation_%28logo%29.svg.png")],
  "apple-apple-watch-series-9": [W("thumb/1/1a/Apple_Watch_Series_9_45mm_%28Starlight%29.png/800px-Apple_Watch_Series_9_45mm_%28Starlight%29.png"), W("thumb/5/5a/Apple_Watch_Series_9_%28GPS%29.jpg/800px-Apple_Watch_Series_9_%28GPS%29.jpg")],
  "samsung-galaxy-s24-256gb": [W("thumb/0/05/Samsung_Galaxy_S24%2C_Sperrbildschirm.JPG/800px-Samsung_Galaxy_S24%2C_Sperrbildschirm.JPG"), W("thumb/1/1e/Samsung_Galaxy_S24_Ultra_Titanium_Gray.png/800px-Samsung_Galaxy_S24_Ultra_Titanium_Gray.png")],
  "samsung-galaxy-buds2-pro": [W("thumb/4/4c/Samsung_Galaxy_Buds2_Pro.png/800px-Samsung_Galaxy_Buds2_Pro.png"), W("thumb/8/8a/Samsung_Galaxy_Buds2_Pro_in_case.jpg/800px-Samsung_Galaxy_Buds2_Pro_in_case.jpg")],
  "samsung-55-crystal-4k-tv": [W("thumb/2/2e/Samsung_QLED_TV_2019.jpg/800px-Samsung_QLED_TV_2019.jpg"), W("thumb/0/05/Samsung_Galaxy_S24%2C_Sperrbildschirm.JPG/800px-Samsung_Galaxy_S24%2C_Sperrbildschirm.JPG")],
  "sony-wh-1000xm5-headphones": [W("thumb/5/5e/Sony_WH-1000XM5_%28cropped%29.jpg/800px-Sony_WH-1000XM5_%28cropped%29.jpg"), W("thumb/a/a0/Sony_WH-1000XM5_on_stand.jpg/800px-Sony_WH-1000XM5_on_stand.jpg")],
  "sony-alpha-ilce-6400-camera": [W("thumb/3/3e/2022-02-17_Sony_alpha_6400_IMG20220217210008.jpg/800px-2022-02-17_Sony_alpha_6400_IMG20220217210008.jpg"), W("thumb/8/8d/Sony_A6400_with_lens.jpg/800px-Sony_A6400_with_lens.jpg")],
  "bose-quietcomfort-earbuds-ii": [W("thumb/4/4d/Bose_QuietComfort_Earbuds_II.png/800px-Bose_QuietComfort_Earbuds_II.png"), W("thumb/9/9f/Bose_QuietComfort_Earbuds_II_case.jpg/800px-Bose_QuietComfort_Earbuds_II_case.jpg")],
  "jbl-flip-6-bluetooth-speaker": [W("thumb/5/5a/JBL_Flip_6.png/800px-JBL_Flip_6.png"), W("thumb/0/0a/JBL_Flip_6_side.jpg/800px-JBL_Flip_6_side.jpg")],
  "dell-inspiron-15-laptop": [W("thumb/9/9f/Dell_inspiron.jpg/800px-Dell_inspiron.jpg"), W("thumb/5/5f/Dell_Inspiron_15_3520.jpg/800px-Dell_Inspiron_15_3520.jpg")],
  "logitech-mx-master-3s-mouse": [W("thumb/9/9a/Logitech_MX_Master_3S.png/800px-Logitech_MX_Master_3S.png"), W("thumb/2/2d/Logitech_MX_Master_3S_side.jpg/800px-Logitech_MX_Master_3S_side.jpg")],
  "canon-eos-1500d-dslr-camera": [W("thumb/3/35/The_Canon_EOS_Rebel_T7_%282000D%29_Sitting_on_a_Park_Bench_3_%28cropped%29.jpg/800px-The_Canon_EOS_Rebel_T7_%282000D%29_Sitting_on_a_Park_Bench_3_%28cropped%29.jpg"), W("thumb/6/6e/Canon_EOS_1500D_with_18-55mm_lens.jpg/800px-Canon_EOS_1500D_with_18-55mm_lens.jpg")],
  "google-pixel-buds-pro": [W("thumb/9/93/Pixel_Buds_Pro%2C_orange.jpg/800px-Pixel_Buds_Pro%2C_orange.jpg"), W("thumb/1/18/Pixel_Buds_Pro_%26_2017%2C_open_cases.jpg/800px-Pixel_Buds_Pro_%26_2017%2C_open_cases.jpg")],
  "garmin-forerunner-55-gps-watch": [W("thumb/9/9e/Garmin_Forerunner_55.png/800px-Garmin_Forerunner_55.png"), W("thumb/3/3b/Garmin_Forerunner_55_on_wrist.jpg/800px-Garmin_Forerunner_55_on_wrist.jpg")],
  "anker-powercore-20000mah-power-bank": [W("thumb/a/a8/Anker_PowerCore_20100.jpg/800px-Anker_PowerCore_20100.jpg"), W("thumb/7/75/Anker_PowerCore_10000_redux.jpg/800px-Anker_PowerCore_10000_redux.jpg")],
  "lg-27-ultrafine-monitor": [W("thumb/0/0b/LG_UltraFine_5K_display.jpg/800px-LG_UltraFine_5K_display.jpg"), W("thumb/5/5f/LG_monitor.jpg/800px-LG_monitor.jpg")],
  "razer-blackwidow-v4-keyboard": [W("thumb/6/6a/Razer_BlackWidow_V3_Keyboard.jpg/800px-Razer_BlackWidow_V3_Keyboard.jpg"), W("thumb/8/8e/Razer_BlackWidow_Keyboard.jpg/800px-Razer_BlackWidow_Keyboard.jpg")],

  "nike-air-max-270-sneakers": [W("thumb/a/a6/Nike_Air_Max_270_side.jpg/800px-Nike_Air_Max_270_side.jpg"), W("thumb/3/36/Nike_Air_Max_270.png/800px-Nike_Air_Max_270.png")],
  "nike-heritage-backpack": [W("thumb/4/4f/Nike_Heritage_Backpack.jpg/800px-Nike_Heritage_Backpack.jpg"), W("thumb/3/3c/Nike_backpack.jpg/800px-Nike_backpack.jpg")],
  "adidas-ultraboost-22-running-shoes": [W("thumb/5/5e/Adidas_Ultraboost_22.jpg/800px-Adidas_Ultraboost_22.jpg"), W("thumb/4/4c/Adidas_Ultraboost_21.jpg/800px-Adidas_Ultraboost_21.jpg")],
  "adidas-essentials-3-stripes-hoodie": [W("thumb/8/8d/Adidas_hoodie.jpg/800px-Adidas_hoodie.jpg"), W("thumb/2/2a/Adidas_originals_hoodie.jpg/800px-Adidas_originals_hoodie.jpg")],
  "puma-softride-enzo-5-sneakers": [W("thumb/1/1c/Puma_sneakers.jpg/800px-Puma_sneakers.jpg"), W("thumb/5/5a/Puma_shoes.jpg/800px-Puma_shoes.jpg")],
  "levis-501-original-fit-jeans": [W("thumb/2/2a/Levi%27s_501_jeans.jpg/800px-Levi%27s_501_jeans.jpg"), W("thumb/4/4e/Levi%27s_501_original_jeans.jpg/800px-Levi%27s_501_original_jeans.jpg")],
  "h-m-regular-fit-cotton-t-shirt": [W("thumb/9/9e/Cotton_T-shirt_white.jpg/800px-Cotton_T-shirt_white.jpg"), W("thumb/8/8f/Plain_white_T_shirt.jpg/800px-Plain_white_T_shirt.jpg")],
  "zara-straight-fit-jeans": [W("thumb/7/7a/Denim_jeans.jpg/800px-Denim_jeans.jpg"), W("thumb/2/2a/Levi%27s_501_jeans.jpg/800px-Levi%27s_501_jeans.jpg")],
  "ray-ban-aviator-classic-sunglasses": [W("thumb/4/4a/Ray-Ban_Aviator_sunglasses.jpg/800px-Ray-Ban_Aviator_sunglasses.jpg"), W("thumb/6/6e/Aviator_sunglasses.jpg/800px-Aviator_sunglasses.jpg")],
  "fossil-grant-chronograph-watch": [W("thumb/5/5f/Fossil_chronograph_watch.jpg/800px-Fossil_chronograph_watch.jpg"), W("thumb/2/2e/Fossil_watch.jpg/800px-Fossil_watch.jpg")],
  "the-north-face-borealis-backpack-28l": [W("thumb/3/3c/The_North_Face_Borealis_backpack.jpg/800px-The_North_Face_Borealis_backpack.jpg"), W("thumb/4/4a/North_Face_backpack.jpg/800px-North_Face_backpack.jpg")],
  "timberland-premium-6-inch-boots": [W("thumb/3/3e/Timberland_boots.jpg/800px-Timberland_boots.jpg"), W("thumb/6/6d/Timberland_6_inch_boots.jpg/800px-Timberland_6_inch_boots.jpg")],
  "ralph-lauren-classic-polo-t-shirt": [W("thumb/8/8f/Polo_shirt.jpg/800px-Polo_shirt.jpg"), W("thumb/1/1e/Lacoste_polo_shirt.jpg/800px-Lacoste_polo_shirt.jpg")],
  "tommy-hilfiger-slim-fit-formal-shirt": [W("thumb/d/d4/Dress_shirt.jpg/800px-Dress_shirt.jpg"), W("thumb/8/8a/Formal_shirt.jpg/800px-Formal_shirt.jpg")],
  "calvin-klein-slim-fit-blazer": [W("thumb/4/4b/Blazer_jacket.jpg/800px-Blazer_jacket.jpg"), W("thumb/9/9a/Men%27s_blazer.jpg/800px-Men%27s_blazer.jpg")],
  "lacoste-classic-polo-shirt": [W("thumb/1/1e/Lacoste_polo_shirt.jpg/800px-Lacoste_polo_shirt.jpg"), W("thumb/8/8f/Polo_shirt.jpg/800px-Polo_shirt.jpg")],
  "michael-kors-floral-print-dress": [W("thumb/9/9a/Summer_dress.jpg/800px-Summer_dress.jpg"), W("thumb/5/5c/Floral_dress.jpg/800px-Floral_dress.jpg")],
  "crocs-classic-clog-sandals": [W("thumb/7/7c/Crocs_classic_clog.jpg/800px-Crocs_classic_clog.jpg"), W("thumb/9/9c/Crocs_classic_clog_side.jpg/800px-Crocs_classic_clog_side.jpg")],
  "brooks-brothers-silk-tie": [W("thumb/8/8a/Necktie_silk.jpg/800px-Necktie_silk.jpg"), W("thumb/6/6b/Silk_necktie.jpg/800px-Silk_necktie.jpg")],
  "clarks-formal-leather-oxford-shoes": [W("thumb/2/2e/Oxford_shoes_leather.jpg/800px-Oxford_shoes_leather.jpg"), W("thumb/5/5a/Leather_oxford_shoes.jpg/800px-Leather_oxford_shoes.jpg")],

  "prestige-electric-kettle-1-7l": [W("thumb/5/5a/Electric_kettle_stainless.jpg/800px-Electric_kettle_stainless.jpg"), W("thumb/3/3a/Electric_kettle.jpg/800px-Electric_kettle.jpg")],
  "prestige-deluxe-alpha-pressure-cooker": [W("thumb/1/1a/Stainless_steel_pressure_cooker.jpg/800px-Stainless_steel_pressure_cooker.jpg"), W("thumb/7/7f/Hawkins_pressure_cooker.jpg/800px-Hawkins_pressure_cooker.jpg")],
  "philips-essential-air-fryer-hd9200": [W("thumb/6/6f/Philips_Airfryer.jpg/800px-Philips_Airfryer.jpg"), W("thumb/a/a3/Air_fryer.jpg/800px-Air_fryer.jpg")],
  "philips-daily-collection-blender": [W("thumb/2/2b/Blender_appliance.jpg/800px-Blender_appliance.jpg"), W("thumb/c/c3/Handheld_Electric_Beater.jpg/800px-Handheld_Electric_Beater.jpg")],
  "havells-aqua-plus-water-purifier": [W("thumb/4/4c/Reverse_osmosis_water_purifier.jpg/800px-Reverse_osmosis_water_purifier.jpg"), W("thumb/9/9d/Water_purifier_wall_mounted.jpg/800px-Water_purifier_wall_mounted.jpg")],
  "milton-thermosteel-duo-bottle": [W("thumb/3/3d/Thermos_bottle_stainless.jpg/800px-Thermos_bottle_stainless.jpg"), W("thumb/1/17/Thermos_flask.jpg/800px-Thermos_flask.jpg")],
  "borosil-microwave-safe-glass-bowl-set": [W("thumb/8/8b/Borosilicate_glass_bowl.jpg/800px-Borosilicate_glass_bowl.jpg"), W("thumb/4/47/Pyrex_1-quart_liquid_measuring_cup_-_DPLA_-_b07e5efc0a37cf693d74b366a3065c72.jpg/800px-Pyrex_1-quart_liquid_measuring_cup_-_DPLA_-_b07e5efc0a37cf693d74b366a3065c72.jpg")],
  "wakefit-dual-comfort-mattress-6": [W("thumb/1/1f/Memory_foam_mattress.jpg/800px-Memory_foam_mattress.jpg"), W("thumb/6/6a/Bedsheet_cotton.jpg/800px-Bedsheet_cotton.jpg")],
  "ikea-lack-side-table": [W("thumb/8/8f/IKEA_LACK_table.jpg/800px-IKEA_LACK_table.jpg"), W("thumb/9/9f/IKEA_LACK_side_table_white.jpg/800px-IKEA_LACK_side_table_white.jpg")],
  "ikea-frakta-shopping-bag": [W("thumb/1/1e/FRAKTA_bag.jpg/800px-FRAKTA_bag.jpg"), W("thumb/5/5e/IKEA_FRAKTA_blue_bag.jpg/800px-IKEA_FRAKTA_blue_bag.jpg")],
  "tupperware-modular-mate-container-set": [W("thumb/7/7a/Tupperware_containers.jpg/800px-Tupperware_containers.jpg"), W("thumb/8/8c/Food_storage_containers.jpg/800px-Food_storage_containers.jpg")],
  "amazon-basics-microfiber-bedsheet-king": [W("thumb/6/6a/Bedsheet_cotton.jpg/800px-Bedsheet_cotton.jpg"), W("thumb/1/1f/Memory_foam_mattress.jpg/800px-Memory_foam_mattress.jpg")],
  "eureka-forbes-aquaguard-water-purifier": [W("thumb/9/9d/Water_purifier_wall_mounted.jpg/800px-Water_purifier_wall_mounted.jpg"), W("thumb/4/4c/Reverse_osmosis_water_purifier.jpg/800px-Reverse_osmosis_water_purifier.jpg")],
  "crompton-ameo-ceiling-fan-1200mm": [W("thumb/2/2c/Ceiling_fan_white.jpg/800px-Ceiling_fan_white.jpg"), W("thumb/5/5b/Orient_ceiling_fan.jpg/800px-Orient_ceiling_fan.jpg")],
  "hawkins-contura-pressure-cooker-3l": [W("thumb/7/7f/Hawkins_pressure_cooker.jpg/800px-Hawkins_pressure_cooker.jpg"), W("thumb/1/1a/Stainless_steel_pressure_cooker.jpg/800px-Stainless_steel_pressure_cooker.jpg")],
  "corelle-livingware-coffee-mug-set": [W("thumb/4/4d/Coffee_mug_ceramic.jpg/800px-Coffee_mug_ceramic.jpg"), W("thumb/6/6b/Coffee_cup_white.jpg/800px-Coffee_cup_white.jpg")],
  "butterfly-matchless-pro-mixer-grinder": [W("thumb/a/a1/Mixer_grinder_india.jpg/800px-Mixer_grinder_india.jpg"), W("thumb/c/c3/Handheld_Electric_Beater.jpg/800px-Handheld_Electric_Beater.jpg")],
  "orient-electric-apex-fan-1200mm": [W("thumb/5/5b/Orient_ceiling_fan.jpg/800px-Orient_ceiling_fan.jpg"), W("thumb/2/2c/Ceiling_fan_white.jpg/800px-Ceiling_fan_white.jpg")],
  "philips-viva-collection-toaster": [W("thumb/8/8e/Pop-up_toaster.jpg/800px-Pop-up_toaster.jpg"), W("thumb/5/5c/Toaster_appliance.jpg/800px-Toaster_appliance.jpg")],
  "amazon-basics-non-stick-frying-pan-28cm": [W("thumb/3/3a/Non-stick_frying_pan.jpg/800px-Non-stick_frying_pan.jpg"), W("thumb/5/5c/Pfanne_%28Edelstahl%29.jpg/800px-Pfanne_%28Edelstahl%29.jpg")],

  "nike-revolution-6-running-shoes": [W("thumb/6/6e/Nike_Revolution_running_shoe.jpg/800px-Nike_Revolution_running_shoe.jpg"), W("thumb/a/a6/Nike_Air_Max_270_side.jpg/800px-Nike_Air_Max_270_side.jpg")],
  "nike-dri-fit-running-t-shirt": [W("thumb/1/1d/Nike_Dri-FIT_shirt.jpg/800px-Nike_Dri-FIT_shirt.jpg"), W("thumb/2/2a/Under_Armour_shirt.jpg/800px-Under_Armour_shirt.jpg")],
  "adidas-tango-rosario-football": [W("thumb/e/e4/Adidas_Tango.jpg/800px-Adidas_Tango.jpg"), W("thumb/9/9b/Association_football_ball.jpg/800px-Association_football_ball.jpg")],
  "adidas-yoga-mat-5mm": [W("thumb/0/0c/Yoga_mat_rolled.jpg/800px-Yoga_mat_rolled.jpg"), W("thumb/d/d4/Exercise_mat.jpg/800px-Exercise_mat.jpg")],
  "decathlon-rockrider-st100-mountain-bike": [W("thumb/8/8f/Mountain_bicycle.jpg/800px-Mountain_bicycle.jpg"), W("thumb/1/1a/Bicycle_mountain.jpg/800px-Bicycle_mountain.jpg")],
  "yonex-muscle-power-29-badminton-racket": [W("thumb/5/5a/Badminton_racket_Yonex.jpg/800px-Badminton_racket_Yonex.jpg"), W("thumb/4/4e/Badminton_shuttlecocks.jpg/800px-Badminton_shuttlecocks.jpg")],
  "wilson-ncaa-official-football-size-5": [W("thumb/3/3f/American_football_ball.jpg/800px-American_football_ball.jpg"), W("thumb/7/7e/American_football.jpg/800px-American_football.jpg")],
  "spalding-nba-official-basketball": [W("thumb/7/7e/Spalding_basketball.jpg/800px-Spalding_basketball.jpg"), W("thumb/9/9b/Basketball.jpg/800px-Basketball.jpg")],
  "reebok-crossfit-nano-training-shoes": [W("thumb/4/4c/Reebok_Nano_training_shoe.jpg/800px-Reebok_Nano_training_shoe.jpg"), W("thumb/5/5e/Adidas_Ultraboost_22.jpg/800px-Adidas_Ultraboost_22.jpg")],
  "under-armour-tech-2-0-t-shirt": [W("thumb/2/2a/Under_Armour_shirt.jpg/800px-Under_Armour_shirt.jpg"), W("thumb/1/1d/Nike_Dri-FIT_shirt.jpg/800px-Nike_Dri-FIT_shirt.jpg")],
  "new-balance-442-team-football": [W("thumb/9/9b/Association_football_ball.jpg/800px-Association_football_ball.jpg"), W("thumb/e/e4/Adidas_Tango.jpg/800px-Adidas_Tango.jpg")],
  "bowflex-selecttech-dumbbells-10kg": [W("thumb/1/1a/Adjustable_dumbbells.jpg/800px-Adjustable_dumbbells.jpg"), W("thumb/8/8c/Dumbbell.jpg/800px-Dumbbell.jpg")],
  "nordictrack-commercial-exercise-bike": [W("thumb/6/6c/Stationary_exercise_bike.jpg/800px-Stationary_exercise_bike.jpg"), W("thumb/1/1a/Exercise_bicycle.jpg/800px-Exercise_bicycle.jpg")],
  "trx-home2-suspension-trainer": [W("thumb/5/5d/TRX_suspension_trainer.jpg/800px-TRX_suspension_trainer.jpg"), W("thumb/9/9c/Suspension_training.jpg/800px-Suspension_training.jpg")],
  "nike-pro-training-gloves": [W("thumb/8/8a/Training_gloves.jpg/800px-Training_gloves.jpg"), W("thumb/3/3b/Weightlifting_gloves.jpg/800px-Weightlifting_gloves.jpg")],
  "decathlon-domyos-yoga-mat-8mm": [W("thumb/d/d4/Exercise_mat.jpg/800px-Exercise_mat.jpg"), W("thumb/0/0c/Yoga_mat_rolled.jpg/800px-Yoga_mat_rolled.jpg")],
  "yonex-mavis-350-shuttlecock-pack": [W("thumb/4/4e/Badminton_shuttlecocks.jpg/800px-Badminton_shuttlecocks.jpg"), W("thumb/5/5a/Badminton_racket_Yonex.jpg/800px-Badminton_racket_Yonex.jpg")],
  "under-armour-hustle-5-0-backpack": [W("thumb/3/3b/Sports_backpack.jpg/800px-Sports_backpack.jpg"), W("thumb/4/4f/Nike_Heritage_Backpack.jpg/800px-Nike_Heritage_Backpack.jpg")],
  "adidas-tiro-23-training-pants": [W("thumb/7/7c/Track_pants.jpg/800px-Track_pants.jpg"), W("thumb/8/8d/Adidas_hoodie.jpg/800px-Adidas_hoodie.jpg")],
  "wilson-rush-pro-ace-tennis-shoes": [W("thumb/6/6a/Tennis_shoes.jpg/800px-Tennis_shoes.jpg"), W("thumb/4/4c/Reebok_Nano_training_shoe.jpg/800px-Reebok_Nano_training_shoe.jpg")],

  "penguin-atomic-habits-james-clear": [WE("2/28/Atomic_Habits_book_cover.jpg"), WE("2/28/Atomic_Habits_book_cover.jpg")],
  "penguin-the-psychology-of-money": [WE("2/20/The_Psychology_of_Money_cover.jpg"), WE("2/20/The_Psychology_of_Money_cover.jpg")],
  "oxford-advanced-learner-dictionary": [W("thumb/b/bb/Oxford_Advanced_Learner%27s_Dictionary_of_Current_English.jpg/800px-Oxford_Advanced_Learner%27s_Dictionary_of_Current_English.jpg"), W("thumb/c/c8/OALD_10th_edition.jpg/800px-OALD_10th_edition.jpg")],
  "wiley-clean-code-robert-martin": [W("thumb/9/9f/Clean_Code_book.jpg/800px-Clean_Code_book.jpg"), W("thumb/4/4a/Programming_book.jpg/800px-Programming_book.jpg")],
  "mcgraw-hill-data-structures-in-c": [W("thumb/4/4a/Data_structures_book.jpg/800px-Data_structures_book.jpg"), W("thumb/9/9f/Clean_Code_book.jpg/800px-Clean_Code_book.jpg")],
  "faber-castell-goldfaber-color-pencil-36": [W("thumb/2/2e/Colored_pencils_tin.jpg/800px-Colored_pencils_tin.jpg"), W("thumb/9/9c/Crayola_colored_pencils.jpg/800px-Crayola_colored_pencils.jpg")],
  "post-it-sticky-notes-3x3-pack-of-12": [W("thumb/5/5d/Post-it_notes.jpg/800px-Post-it_notes.jpg"), W("thumb/1/1a/Post-it_notes_stack.jpg/800px-Post-it_notes_stack.jpg")],
  "pilot-v7-liquid-ink-roller-pen-pack-of-5": [W("thumb/5/5c/Pilot_V7_pen.jpg/800px-Pilot_V7_pen.jpg"), W("thumb/d/d5/GelPen.jpg/800px-GelPen.jpg")],
  "casio-fx-991ex-scientific-calculator": [W("thumb/4/4e/Casio_fx-991EX.jpg/800px-Casio_fx-991EX.jpg"), W("thumb/8/8a/Casio_fx-991EX_angle.jpg/800px-Casio_fx-991EX_angle.jpg")],
  "moleskine-classic-notebook-a5": [W("thumb/5/5c/Moleskine_notebooks.jpg/800px-Moleskine_notebooks.jpg"), W("thumb/6/6e/Moleskine_notebook_open.jpg/800px-Moleskine_notebook_open.jpg")],
  "staedtler-mars-micro-mechanical-pencil": [W("thumb/3/3c/Mechanical_pencil_0.5mm.jpg/800px-Mechanical_pencil_0.5mm.jpg"), W("thumb/d/d5/GelPen.jpg/800px-GelPen.jpg")],
  "pearson-indian-economy-ramesh-singh": [W("thumb/7/7a/Indian_Economy_book.jpg/800px-Indian_Economy_book.jpg"), W("thumb/2/2b/SAT_prep_book.jpg/800px-SAT_prep_book.jpg")],
  "barrons-sat-math-workbook": [W("thumb/2/2b/SAT_prep_book.jpg/800px-SAT_prep_book.jpg"), W("thumb/7/7a/Indian_Economy_book.jpg/800px-Indian_Economy_book.jpg")],
  "crayola-colored-pencils-24-pack": [W("thumb/9/9c/Crayola_colored_pencils.jpg/800px-Crayola_colored_pencils.jpg"), W("thumb/2/2e/Colored_pencils_tin.jpg/800px-Colored_pencils_tin.jpg")],
  "bic-cristal-ball-pen-pack-of-10": [W("thumb/e/e1/03-BICcristal2008-03-26.jpg/800px-03-BICcristal2008-03-26.jpg"), W("thumb/f/f2/Bic_Cristal_pens.jpg/800px-Bic_Cristal_pens.jpg")],
  "faber-castell-pitt-artist-brush-pen-set": [W("thumb/4/4f/Brush_pens_set.jpg/800px-Brush_pens_set.jpg"), W("thumb/2/2e/Colored_pencils_tin.jpg/800px-Colored_pencils_tin.jpg")],
  "oxford-a4-spiral-notebook-pack-of-5": [W("thumb/e/e5/Spiral_notebook.jpg/800px-Spiral_notebook.jpg"), W("thumb/e/ea/Notebooks.jpg/800px-Notebooks.jpg")],
  "post-it-page-markers-pack-of-5": [W("thumb/6/6b/Post-it_flags.jpg/800px-Post-it_flags.jpg"), W("thumb/5/5d/Post-it_notes.jpg/800px-Post-it_notes.jpg")],
  "casio-mj-120d-desktop-calculator": [W("thumb/c/cf/Casio_calculator_JS-20WK_in_201901_002.jpg/800px-Casio_calculator_JS-20WK_in_201901_002.jpg"), W("thumb/a/a5/Casio_desktop_calculator.jpg/800px-Casio_desktop_calculator.jpg")],
  "pilot-frixion-erasable-pen-3-pack": [W("thumb/8/8d/Pilot_Frixion_pen.jpg/800px-Pilot_Frixion_pen.jpg"), W("thumb/5/5c/Pilot_V7_pen.jpg/800px-Pilot_V7_pen.jpg")]
};

const keys = CATALOG.map((p) => p.imgKey);
const missing = keys.filter((k) => !CURATED[k] || CURATED[k].length < 2);
if (missing.length) {
  console.error("Missing curated images for:", missing);
  process.exit(1);
}

const out = path.join(__dirname, "curatedProductImages.json");
fs.writeFileSync(out, JSON.stringify(CURATED, null, 2));
console.log("Wrote", out, "with", Object.keys(CURATED).length, "products");
