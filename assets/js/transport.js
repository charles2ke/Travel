/**
 * Public transport guide — data + rendering for public-transport.html.
 *
 * Every country has:
 *   name       – country name (matches the names used on Tito's Travel Map)
 *   region     – continent / region used for filtering
 *   modes      – list of MODE keys available to visitors
 *   highlights – the main systems a traveller is likely to use
 *   tip        – a practical ticketing / safety / planning tip
 *
 * Information is a general overview for trip planning. Timetables, fares and
 * service levels change, so always confirm with the local operator before
 * travelling.
 */
'use strict';

const MODES = {
  metro:   { icon: '🚇', label: 'Metro / subway' },
  tram:    { icon: '🚊', label: 'Tram / light rail' },
  rail:    { icon: '🚆', label: 'Trains' },
  bus:     { icon: '🚌', label: 'Buses' },
  minibus: { icon: '🚐', label: 'Minibuses / shared taxis' },
  ferry:   { icon: '⛴️', label: 'Ferries / boats' },
  cable:   { icon: '🚡', label: 'Cable cars' },
  moto:    { icon: '🛺', label: 'Moto / rickshaw taxis' },
};

const REGIONS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'];

/**
 * Date each region's entries were last checked against operator websites, as
 * YYYY-MM-DD. Leave null until someone has actually checked them; the weekly
 * content check reports regions that are unverified or out of date.
 */
const REGION_LAST_VERIFIED = {
  Africa: null,
  Asia: null,
  Europe: null,
  'North America': null,
  'South America': null,
  Oceania: null,
};

const ADVISORY = 'Check your government\'s travel advisory before planning any travel here.';

function c(name, region, modes, highlights, tip) {
  return { name, region, modes: modes.split(' '), highlights, tip };
}

const TRANSPORT_DATA = [
  // ── Africa ────────────────────────────────────────────────────────────────
  c('Algeria', 'Africa', 'metro tram rail bus minibus', 'Algiers Metro and tram, trams in Oran and Constantine, SNTF intercity and suburban trains, city and long-distance buses.', 'Buy metro and tram tickets at stations; shared taxis cover many intercity routes.'),
  c('Angola', 'Africa', 'rail bus minibus', 'Blue-and-white candongueiro minibuses in Luanda, Luanda and Benguela railway lines, intercity coaches.', 'Candongueiros are cheap but crowded; agree on the destination before boarding.'),
  c('Benin', 'Africa', 'bus minibus moto', 'Zémidjan motorbike taxis dominate Cotonou; shared taxis and coaches link towns.', 'Agree on the zémidjan fare before setting off and ask for a helmet.'),
  c('Botswana', 'Africa', 'bus minibus', 'Combi minibuses in Gaborone and other towns, intercity buses between major centres.', 'Combis follow fixed routes; ask locals which combi number serves your stop.'),
  c('Burkina Faso', 'Africa', 'bus minibus moto', 'SOTRACO city buses in Ouagadougou, private intercity coach companies, shared taxis.', ADVISORY),
  c('Burundi', 'Africa', 'bus minibus', 'Minibuses and shared taxis in Bujumbura, intercity minibuses to other towns.', 'Minibuses leave when full; carry small banknotes.'),
  c('Cameroon', 'Africa', 'rail bus minibus moto', 'Camrail trains (Douala–Yaoundé, Yaoundé–Ngaoundéré), intercity buses, shared taxis and moto-taxis.', 'Book Camrail sleeper seats in advance for the overnight Ngaoundéré train.'),
  c('Cape Verde', 'Africa', 'bus minibus ferry', 'Aluguer shared minibuses on each island, city buses in Praia and Mindelo, inter-island ferries.', 'Inter-island ferries can be affected by sea conditions; allow buffer time.'),
  c('Central African Republic', 'Africa', 'bus minibus ferry', 'Shared taxis and buses in Bangui; river boats; very limited road transport elsewhere.', ADVISORY),
  c('Chad', 'Africa', 'bus minibus', 'Minibuses and shared taxis in N\'Djamena, long-distance buses between towns.', ADVISORY),
  c('Comoros', 'Africa', 'minibus ferry', 'Shared taxis on each island, boats between Grande Comore, Mohéli and Anjouan.', 'Shared taxis follow set routes; boat schedules change frequently.'),
  c('Congo', 'Africa', 'rail bus minibus', 'Buses and shared taxis in Brazzaville and Pointe-Noire, CFCO railway between the two cities.', 'Use licensed taxis and travel by day where possible.'),
  c('Democratic Republic of the Congo', 'Africa', 'bus minibus ferry moto', 'Buses, minibuses and moto-taxis in Kinshasa, river boats on the Congo River, ferries to Brazzaville.', ADVISORY),
  c('Djibouti', 'Africa', 'rail minibus', 'Minibuses in Djibouti City and the electric Ethiopia–Djibouti Railway to Addis Ababa.', 'Railway tickets are sold at the station; check departure days in advance.'),
  c('Egypt', 'Africa', 'metro tram rail bus minibus ferry', 'Cairo Metro, Egyptian National Railways (Cairo–Alexandria–Luxor–Aswan, including sleeper trains), Alexandria trams, buses, microbuses and Nile ferries.', 'Ride-hailing apps such as Uber and Careem avoid taxi fare haggling.'),
  c('Equatorial Guinea', 'Africa', 'bus minibus', 'Shared taxis and some buses in Malabo and Bata; flights or boats between Bioko Island and the mainland.', 'Shared taxis pick up extra passengers along the way; fares are per seat.'),
  c('Eritrea', 'Africa', 'bus minibus', 'City buses and minibuses in Asmara, intercity buses between major towns.', 'Visitors may need travel permits to leave Asmara; confirm before planning trips.'),
  c('Eswatini', 'Africa', 'bus minibus', 'Kombi minibuses and buses, especially between Mbabane and Manzini.', 'Kombis leave from central bus ranks once full.'),
  c('Ethiopia', 'Africa', 'tram rail bus minibus', 'Addis Ababa Light Rail, Anbessa city buses, blue-and-white minibuses, intercity coaches, Ethiopia–Djibouti Railway.', 'Book intercity coaches a day ahead; many depart very early in the morning.'),
  c('Gabon', 'Africa', 'rail bus minibus', 'Trans-Gabon Railway (Owendo/Libreville–Franceville), shared taxis and buses in Libreville.', 'Reserve Trans-Gabon train seats ahead of travel.'),
  c('Gambia', 'Africa', 'bus minibus ferry', 'Gelly-gelly minibuses, bush taxis, GTSC buses and the Banjul–Barra ferry.', 'The Banjul–Barra ferry can be crowded; arrive early.'),
  c('Ghana', 'Africa', 'rail bus minibus', 'Trotro minibuses, STC and VIP intercity coaches, Metro Mass Transit buses, limited passenger rail.', 'Ride-hailing apps (Uber, Bolt) are widely used in Accra and Kumasi.'),
  c('Guinea', 'Africa', 'bus minibus moto', 'Shared taxis, minibuses and moto-taxis in Conakry; bush taxis between towns.', 'Bush taxis leave when full; travel early in the day.'),
  c('Guinea-Bissau', 'Africa', 'minibus ferry', 'Toca-toca minibuses in Bissau, shared taxis between towns, boats to the Bijagós Islands.', 'Boats to the Bijagós run on limited schedules; plan around tides.'),
  c('Ivory Coast', 'Africa', 'bus minibus ferry', 'SOTRA buses and water buses in Abidjan, gbaka minibuses, woro-woro shared taxis; Sitarail passenger service to Ouagadougou is suspended.', 'Water buses across the Ébrié Lagoon avoid Abidjan\'s road traffic.'),
  c('Kenya', 'Africa', 'rail bus minibus ferry moto', 'Matatu minibuses, Madaraka Express SGR trains (Nairobi–Mombasa), Nairobi commuter rail, long-distance buses, boda-boda moto-taxis.', 'M-Pesa mobile money is widely used; book SGR tickets online in advance.'),
  c('Lesotho', 'Africa', 'bus minibus', 'Minibus taxis and buses from Maseru, shared "4+1" taxis in town.', 'Mountain roads are slow; start long journeys early.'),
  c('Liberia', 'Africa', 'bus minibus moto', 'Shared taxis, keh-keh tricycles and motorbike taxis in Monrovia, buses between towns.', 'Agree on fares before boarding and avoid travelling after dark.'),
  c('Libya', 'Africa', 'bus minibus', 'Shared taxis and minibuses within and between cities.', ADVISORY),
  c('Madagascar', 'Africa', 'rail bus minibus moto', 'Taxi-brousse bush taxis, taxi-be minibuses in Antananarivo, the FCE train (Fianarantsoa–Manakara), pousse-pousse rickshaws.', 'Taxi-brousse journeys are long; premium operators offer more comfort.'),
  c('Malawi', 'Africa', 'bus minibus ferry', 'Minibuses, intercity coaches, MV Ilala ferry on Lake Malawi.', 'Lake ferry schedules are irregular; confirm sailings locally.'),
  c('Mali', 'Africa', 'bus minibus ferry', 'Sotrama green minibuses in Bamako, intercity buses, seasonal Niger River boats.', ADVISORY),
  c('Mauritania', 'Africa', 'rail bus minibus', 'Shared taxis and intercity buses; the iron-ore train carries some passengers.', ADVISORY),
  c('Mauritius', 'Africa', 'tram bus', 'Metro Express light rail (Port Louis–Curepipe area) and an island-wide bus network.', 'Buses stop running fairly early in the evening; plan late trips by taxi.'),
  c('Morocco', 'Africa', 'tram rail bus minibus', 'ONCF trains including Al Boraq high-speed (Tangier–Casablanca), trams in Casablanca and Rabat-Salé, CTM and Supratours coaches, petit and grand taxis.', 'Insist petit taxis use the meter; book trains on the ONCF app.'),
  c('Mozambique', 'Africa', 'rail bus minibus ferry', 'Chapa minibuses, intercity buses, limited CFM passenger trains, boats to coastal islands.', 'Long-distance buses often depart before dawn.'),
  c('Namibia', 'Africa', 'bus minibus', 'Intercity coaches between Windhoek and major towns, shared taxis and combis.', 'Public transport is sparse outside towns; many visitors rent a car.'),
  c('Niger', 'Africa', 'bus minibus', 'Shared taxis and buses in Niamey, intercity bus companies.', ADVISORY),
  c('Nigeria', 'Africa', 'tram rail bus minibus ferry moto', 'Lagos BRT buses and Lagos Rail Mass Transit (Blue and Red lines), Abuja light rail, NRC trains (Lagos–Ibadan, Abuja–Kaduna), danfo minibuses, keke tricycles, Lagos ferries.', 'Use a Cowry card for Lagos BRT and rail; ride-hailing (Uber, Bolt) is common.'),
  c('Rwanda', 'Africa', 'bus minibus moto', 'Kigali city buses paid with Tap&Go cards, intercity coaches, moto-taxis.', 'Moto-taxi drivers carry a passenger helmet — wear it.'),
  c('Sao Tome and Principe', 'Africa', 'minibus', 'Shared taxis and minibuses on São Tomé; flights or boats to Príncipe.', 'Shared taxis leave from the central market in São Tomé city.'),
  c('Senegal', 'Africa', 'rail bus minibus ferry', 'Dakar TER commuter rail, Dakar BRT, Dakar Dem Dikk buses, sept-place shared taxis, ferries to Gorée Island and Ziguinchor.', 'The TER is the fastest way between central Dakar and Diamniadio.'),
  c('Seychelles', 'Africa', 'bus ferry', 'SPTC buses on Mahé and Praslin, inter-island ferries between Mahé, Praslin and La Digue.', 'Obtain an SPTC visitor travel card before boarding and tap it on the bus reader; book ferries ahead in high season.'),
  c('Sierra Leone', 'Africa', 'bus minibus ferry moto', 'Poda-poda minibuses, keke tricycles, okada motorbikes, water taxis and ferry between Freetown and Lungi airport.', 'Book the airport water taxi in advance for late arrivals.'),
  c('Somalia', 'Africa', 'bus minibus', 'Minibuses and shared taxis in cities.', ADVISORY),
  c('South Africa', 'Africa', 'rail bus minibus', 'Gautrain (Johannesburg–Pretoria–OR Tambo), MyCiTi BRT in Cape Town, Rea Vaya BRT in Johannesburg, Metrorail, minibus taxis, intercity coaches.', 'Ride-hailing apps are a safe option at night; buy a Gautrain card at stations.'),
  c('South Sudan', 'Africa', 'bus minibus moto', 'Minibuses and boda-boda moto-taxis in Juba.', ADVISORY),
  c('Sudan', 'Africa', 'bus minibus', 'Buses and minibuses between and within cities.', ADVISORY),
  c('Tanzania', 'Africa', 'rail bus minibus ferry moto', 'Dar es Salaam BRT, SGR electric trains (Dar es Salaam–Dodoma), TAZARA railway, daladala minibuses, bajaji tricycles, ferries to Zanzibar.', 'Buy Zanzibar ferry tickets only at official ticket offices.'),
  c('Togo', 'Africa', 'bus minibus moto', 'Zémidjan moto-taxis, SOTRAL buses in Lomé, shared taxis between towns.', 'Agree on prices before riding a zémidjan.'),
  c('Tunisia', 'Africa', 'tram rail bus minibus', 'Tunis light rail (Métro léger) and TGM suburban line, SNCFT trains, louage shared minibuses, buses.', 'Louages depart when full from dedicated stations and are quick between cities.'),
  c('Uganda', 'Africa', 'bus minibus moto ferry', 'Matatu minibus taxis, boda-boda moto-taxis, intercity buses, lake ferries (e.g. to the Ssese Islands).', 'App-based boda-bodas (SafeBoda, Uber, Bolt) provide helmets and set fares.'),
  c('Zambia', 'Africa', 'rail bus minibus', 'Minibuses, intercity coaches, TAZARA train to Dar es Salaam, Zambia Railways services.', 'TAZARA trains are slow and can be delayed; treat them as an adventure.'),
  c('Zimbabwe', 'Africa', 'rail bus minibus', 'Kombi minibuses, ZUPCO buses, intercity coaches, limited NRZ passenger trains.', 'Carry small US dollar notes for fares.'),

  // ── Asia ──────────────────────────────────────────────────────────────────
  c('Afghanistan', 'Asia', 'bus minibus', 'Minibuses and shared taxis in cities and between provinces.', ADVISORY),
  c('Armenia', 'Asia', 'metro rail bus minibus', 'Yerevan Metro, buses and marshrutka minibuses, South Caucasus Railway trains (e.g. Yerevan–Gyumri).', 'Taxi apps such as Yandex Go and GG give fixed, low fares in Yerevan.'),
  c('Azerbaijan', 'Asia', 'metro rail bus', 'Baku Metro, BakuBus city buses, Baku airport express bus, ADY intercity trains.', 'Buy a BakıKart to pay for the metro and buses in Baku.'),
  c('Bahrain', 'Asia', 'bus', 'Bahrain Public Transport bus network; no railway.', 'Pay with a GO card; taxis and ride-hailing fill gaps.'),
  c('Bangladesh', 'Asia', 'metro rail bus ferry moto', 'Dhaka Metro Rail (MRT Line 6), Bangladesh Railway intercity trains, buses, river launches from Sadarghat, CNG auto-rickshaws and cycle rickshaws.', 'Book intercity train tickets online in advance; they sell out quickly.'),
  c('Bhutan', 'Asia', 'bus minibus', 'Public buses and shared taxis between towns, city buses in Thimphu; no railways.', 'Most visitors travel with a licensed guide and hired vehicle.'),
  c('Brunei', 'Asia', 'bus ferry', 'Public buses around Bandar Seri Begawan, water taxis to Kampong Ayer.', 'Buses are infrequent and stop early; ride-hailing (Dart) is useful.'),
  c('Cambodia', 'Asia', 'rail bus ferry moto', 'Phnom Penh city buses, tuk-tuks and remorks, intercity buses, Royal Railway trains (Phnom Penh–Sihanoukville), river boats.', 'Ride-hailing apps (Grab, PassApp) avoid tuk-tuk haggling.'),
  c('China', 'Asia', 'metro tram rail bus ferry', 'Metro systems in dozens of cities, the world\'s largest high-speed rail network, city buses and ferries.', 'Book trains on the 12306 app with your passport; set up Alipay or WeChat Pay before arrival.'),
  c('Cyprus', 'Asia', 'bus', 'City and intercity bus network across the island; no railway.', 'Many visitors rent a car for rural areas; buses are cheap between main towns.'),
  c('Georgia', 'Asia', 'metro rail bus minibus cable', 'Tbilisi Metro and buses, marshrutka minibuses, Georgian Railway trains (e.g. Tbilisi–Batumi), cable cars in Tbilisi and other towns.', 'Contactless bank cards work on Tbilisi metro and buses.'),
  c('India', 'Asia', 'metro rail bus ferry moto', 'Metro systems in Delhi, Mumbai, Bengaluru, Kolkata, Chennai, Hyderabad and more; Indian Railways nationwide; Mumbai suburban trains; city and state buses; auto-rickshaws.', 'Book trains on IRCTC well in advance; use Uber or Ola to avoid fare disputes.'),
  c('Indonesia', 'Asia', 'metro tram rail bus ferry moto', 'Jakarta MRT, LRT, KRL Commuter Line and TransJakarta BRT; Whoosh high-speed rail (Jakarta–Bandung); KAI trains on Java and Sumatra; Pelni ferries between islands.', 'Gojek and Grab offer car and motorbike rides; get a stored-value e-money card for Jakarta transit.'),
  c('Iran', 'Asia', 'metro rail bus minibus', 'Metros in Tehran, Mashhad, Isfahan, Shiraz and Tabriz; RAI intercity trains; VIP coaches; shared taxis.', ADVISORY + ' Foreign bank cards generally do not work.'),
  c('Iraq', 'Asia', 'rail bus minibus', 'Shared taxis, minibuses and intercity buses from city garages; limited Baghdad–Basra train.', ADVISORY),
  c('Israel', 'Asia', 'tram rail bus minibus', 'Israel Railways, Tel Aviv Red Line light rail, Jerusalem Light Rail, extensive bus network, sherut shared taxis.', 'Most public transport stops from Friday afternoon to Saturday evening (Shabbat). ' + ADVISORY),
  c('Japan', 'Asia', 'metro tram rail bus ferry', 'Shinkansen bullet trains, JR and private railways, subways in Tokyo, Osaka and other cities, buses and ferries.', 'IC cards (Suica, PASMO, ICOCA) work across most cities; compare Japan Rail Pass prices with single tickets.'),
  c('Jordan', 'Asia', 'bus minibus', 'JETT coaches (Amman–Petra, Aqaba, Dead Sea), Amman BRT, minibuses and shared service taxis.', 'Book JETT seats to Petra a day ahead.'),
  c('Kazakhstan', 'Asia', 'metro rail bus', 'Almaty Metro, city buses, KTZ intercity trains including Talgo services.', 'Taxi apps (Yandex Go) are cheap and widely used.'),
  c('Kuwait', 'Asia', 'bus', 'Public buses run by KPTC and CityBus; no railway.', 'Taxis and ride-hailing apps are the main alternative to buses.'),
  c('Kyrgyzstan', 'Asia', 'bus minibus', 'Marshrutka minibuses, buses and trolleybuses in Bishkek, shared taxis between cities.', 'Shared taxis leave from bus stations when full and are faster than buses.'),
  c('Laos', 'Asia', 'rail bus minibus ferry moto', 'Laos–China Railway (Vientiane–Vang Vieng–Luang Prabang–Boten), Vientiane city buses, songthaews, tuk-tuks, Mekong slow boats.', 'Railway tickets sell out; buy them early via the LCR Ticket app or at stations.'),
  c('Lebanon', 'Asia', 'bus minibus', 'Buses, minibuses and service (shared) taxis; no passenger rail.', ADVISORY),
  c('Malaysia', 'Asia', 'metro tram rail bus ferry', 'Kuala Lumpur LRT, MRT, Monorail and KTM Komuter, KLIA Ekspres, ETS intercity trains, RapidKL buses, Penang ferries.', 'A Touch \'n Go card works on most Klang Valley transit; Grab is widely used.'),
  c('Maldives', 'Asia', 'bus ferry', 'Public ferries and speedboats between islands, buses in Malé and Hulhumalé, seaplanes to resorts.', 'Public ferries are cheap but do not run on every day; check schedules.'),
  c('Mongolia', 'Asia', 'rail bus minibus', 'Ulaanbaatar city buses, Trans-Mongolian Railway, long-distance buses and shared vans to provinces.', 'Use a U-Money card on Ulaanbaatar buses.'),
  c('Myanmar', 'Asia', 'rail bus ferry', 'Yangon Circular Railway, YBS city buses, intercity coaches, Myanma Railways.', ADVISORY),
  c('Nepal', 'Asia', 'bus minibus moto', 'Buses, microbuses and electric tempos; tourist coaches between Kathmandu, Pokhara and Chitwan.', 'Tourist buses are more comfortable than local buses on long routes.'),
  c('North Korea', 'Asia', 'metro tram rail bus', 'Pyongyang Metro, trams and trolleybuses; travel is only possible on state-approved guided tours.', ADVISORY),
  c('Oman', 'Asia', 'bus', 'Mwasalat city buses in Muscat and intercity buses; no railway.', 'Many visitors rent a car; use metered or app taxis (e.g. OTaxi).'),
  c('Pakistan', 'Asia', 'metro rail bus moto', 'Lahore Orange Line metro train, Metrobus BRT in Lahore, Islamabad–Rawalpindi and Multan, Peshawar BRT, Karachi Green Line, Pakistan Railways, intercity coaches.', 'Use ride-hailing apps (inDrive) for city trips.'),
  c('Palestine', 'Asia', 'bus minibus', 'Shared service taxis and buses between towns; checkpoints can delay journeys.', ADVISORY),
  c('Philippines', 'Asia', 'tram bus minibus ferry moto', 'Manila LRT-1, LRT-2 and MRT-3, jeepneys, buses, tricycles and inter-island ferries.', 'Get a beep card for Manila rail; Grab is reliable for cars.'),
  c('Qatar', 'Asia', 'metro tram bus', 'Doha Metro (Red, Gold and Green lines), Lusail Tram, Karwa buses.', 'Buy a Travel Card for the metro; Karwa taxis and ride-hailing cover gaps.'),
  c('Saudi Arabia', 'Asia', 'metro rail bus', 'Haramain High Speed Railway (Makkah–Jeddah–Madinah), Riyadh Metro and Riyadh Bus, SAR intercity trains, SAPTCO coaches.', 'Book trains online; ride-hailing (Careem, Uber) is widely used.'),
  c('Singapore', 'Asia', 'metro tram bus ferry', 'MRT and LRT lines, an extensive bus network, ferries to nearby islands.', 'Tap in and out with a contactless bank card or EZ-Link card.'),
  c('South Korea', 'Asia', 'metro rail bus ferry', 'Seoul and Busan subways, KTX and SRT high-speed trains, intercity and express buses, ferries to Jeju and other islands.', 'Use a T-money card on subways, buses and many taxis.'),
  c('Sri Lanka', 'Asia', 'rail bus moto', 'Sri Lanka Railways (including the scenic Kandy–Ella line), SLTB and private buses, tuk-tuks.', 'Reserve observation-car seats on the hill-country trains early; PickMe and Uber work in cities.'),
  c('Syria', 'Asia', 'bus minibus', 'Buses and microbuses between and within cities.', ADVISORY),
  c('Taiwan', 'Asia', 'metro tram rail bus ferry', 'Taipei and Kaohsiung metros, Taiwan High Speed Rail, TRA trains, buses, YouBike bike share.', 'An EasyCard or iPASS works on metros, buses and convenience stores.'),
  c('Tajikistan', 'Asia', 'bus minibus', 'Buses, trolleybuses and marshrutkas in Dushanbe, shared taxis between regions.', 'Shared 4x4 taxis are the usual way to travel the Pamir Highway.'),
  c('Thailand', 'Asia', 'metro rail bus minibus ferry moto', 'Bangkok BTS Skytrain, MRT and Airport Rail Link, SRT trains, buses, songthaews, tuk-tuks, Chao Phraya Express Boats, island ferries.', 'Contactless bank cards work on many Bangkok lines; Grab and Bolt are widely used.'),
  c('Timor-Leste', 'Asia', 'bus minibus ferry', 'Mikrolet minibuses in Dili, buses and trucks between towns, ferry to Atauro Island.', 'Mikrolets follow numbered routes and charge a flat fare.'),
  c('Turkey', 'Asia', 'metro tram rail bus minibus ferry', 'Istanbul Metro, Marmaray, trams and Bosphorus ferries; Ankara and İzmir metros; YHT high-speed trains; intercity coaches and dolmuş minibuses.', 'Use an İstanbulkart for all Istanbul transit including ferries.'),
  c('Turkmenistan', 'Asia', 'rail bus minibus', 'Ashgabat city buses, Turkmen railways and shared taxis between cities.', 'Tourist visas usually require an arranged tour or guide.'),
  c('United Arab Emirates', 'Asia', 'metro tram bus ferry', 'Dubai Metro, Dubai Tram, buses and abra water taxis; Abu Dhabi and Sharjah bus networks.', 'Use a Nol card in Dubai and a Hafilat card on Abu Dhabi buses.'),
  c('Uzbekistan', 'Asia', 'metro rail bus', 'Tashkent Metro, Afrosiyob high-speed trains (Tashkent–Samarkand–Bukhara), city buses.', 'Book Afrosiyob tickets early on the Uzbekistan Railways website or app.'),
  c('Vietnam', 'Asia', 'metro rail bus ferry moto', 'Hanoi Metro lines, Ho Chi Minh City Metro Line 1, Reunification Express trains, sleeper buses, city buses.', 'Grab, Be and Xanh SM offer car and motorbike rides at fixed prices.'),
  c('Yemen', 'Asia', 'bus minibus', 'Minibuses and shared taxis.', ADVISORY),

  // ── Europe ────────────────────────────────────────────────────────────────
  c('Albania', 'Europe', 'bus minibus', 'City buses in Tirana, buses and furgon minibuses between towns; the rail network is very limited.', 'Furgons leave from informal stops when full; ask locals where to catch them.'),
  c('Andorra', 'Europe', 'bus', 'National bus lines linking the parishes; coaches from Barcelona and Toulouse. No railway or airport.', 'Book cross-border coaches ahead, especially in ski season.'),
  c('Austria', 'Europe', 'metro tram rail bus', 'ÖBB Railjet and Nightjet trains, WESTbahn, Vienna U-Bahn, trams and buses in all major cities.', 'The KlimaTicket covers almost all public transport for long stays.'),
  c('Belarus', 'Europe', 'metro rail bus', 'Minsk Metro, Belarusian Railway, city and intercity buses.', ADVISORY),
  c('Belgium', 'Europe', 'metro tram rail bus', 'SNCB/NMBS trains, Brussels Metro and trams (STIB-MIVB), De Lijn and TEC buses, the Coast Tram.', 'Contactless bank cards work on Brussels STIB services.'),
  c('Bosnia and Herzegovina', 'Europe', 'tram rail bus', 'Sarajevo trams and buses, Sarajevo–Mostar train, intercity buses.', 'The Sarajevo–Mostar train is one of the most scenic rides in the Balkans.'),
  c('Bulgaria', 'Europe', 'metro tram rail bus', 'Sofia Metro, trams and buses, BDZ trains, intercity buses.', 'Intercity buses are often faster than trains.'),
  c('Croatia', 'Europe', 'tram rail bus ferry', 'Zagreb trams, HŽPP trains, extensive intercity buses, Jadrolinija ferries to the islands.', 'Book summer ferry and catamaran tickets online ahead.'),
  c('Czechia', 'Europe', 'metro tram rail bus', 'Prague Metro, trams and buses, ČD, RegioJet and Leo Express trains.', 'Buy Prague tickets in the PID Lítačka app or at machines; validate paper tickets.'),
  c('Denmark', 'Europe', 'metro rail bus ferry', 'Copenhagen Metro and S-tog, DSB trains, buses and ferries to the islands.', 'Buy tickets in the DOT or DSB apps, or at station machines.'),
  c('Estonia', 'Europe', 'tram rail bus ferry', 'Tallinn trams and buses, Elron trains, intercity coaches, ferries to Helsinki and the islands.', 'Tallinn residents ride free, but visitors need a ticket — buy one in an official ticket app or on an Ühiskaart card.'),
  c('Finland', 'Europe', 'metro tram rail bus ferry', 'VR trains, Helsinki Metro, trams and buses, Tampere tram, ferries to Suomenlinna and the archipelago.', 'Use the HSL app for Helsinki-region tickets.'),
  c('France', 'Europe', 'metro tram rail bus ferry', 'SNCF TGV inOui, Ouigo and TER trains; Paris Métro and RER; metros in Lyon, Marseille, Lille, Toulouse and Rennes; trams in many cities.', 'Book TGV tickets early on SNCF Connect for the best fares.'),
  c('Germany', 'Europe', 'metro tram rail bus ferry', 'Deutsche Bahn ICE and regional trains, U-Bahn and S-Bahn networks, trams and buses in most cities.', 'The monthly Deutschlandticket covers all local and regional transport nationwide.'),
  c('Greece', 'Europe', 'metro tram rail bus ferry', 'Athens Metro, tram and buses, Thessaloniki Metro, Hellenic Train services, KTEL intercity buses, island ferries.', 'Book summer island ferries in advance; schedules vary by season.'),
  c('Hungary', 'Europe', 'metro tram rail bus ferry', 'Budapest Metro, trams and buses (BKK), MÁV trains, Volánbusz coaches, Danube boats.', 'Validate paper tickets or buy in the BudapestGO app.'),
  c('Iceland', 'Europe', 'bus ferry', 'Strætó city and long-distance buses, Flybus airport coach, ferries such as Herjólfur to the Westman Islands. No railways.', 'Long-distance buses are limited, especially in winter; many visitors rent a car.'),
  c('Ireland', 'Europe', 'tram rail bus', 'Irish Rail intercity trains, Dublin DART, Luas trams, Dublin Bus, Bus Éireann.', 'A Leap Card gives cheaper fares across Dublin transport.'),
  c('Italy', 'Europe', 'metro tram rail bus ferry', 'Trenitalia Frecciarossa and Italo high-speed trains, metros in Rome, Milan, Naples, Turin and others, trams, buses, Venice vaporetti, island ferries.', 'Validate regional paper tickets before boarding.'),
  c('Kosovo', 'Europe', 'rail bus', 'City buses in Pristina, frequent intercity buses, limited passenger rail.', 'Intercity buses are the easiest way to travel between towns.'),
  c('Latvia', 'Europe', 'tram rail bus', 'Riga trams, trolleybuses and buses, Pasažieru vilciens trains, intercity coaches.', 'E-tickets for Riga transport can be bought in the Rīgas Satiksme app.'),
  c('Liechtenstein', 'Europe', 'rail bus', 'LIEmobil buses throughout the country; the Feldkirch–Buchs railway has stops in Liechtenstein.', 'Most visitors arrive via buses from Sargans or Buchs in Switzerland.'),
  c('Lithuania', 'Europe', 'rail bus', 'Buses and trolleybuses in Vilnius and Kaunas, LTG Link trains, intercity coaches.', 'Buy city tickets in the official local transport apps or at kiosks.'),
  c('Luxembourg', 'Europe', 'tram rail bus', 'Buses, the Luxembourg City tram and CFL trains.', 'Public transport is free nationwide (except first-class train travel).'),
  c('Malta', 'Europe', 'bus ferry', 'Malta Public Transport buses, harbour ferries (Valletta–Sliema, Three Cities), Gozo Channel ferry and fast ferry.', 'The harbour ferries are often quicker than buses across Valletta\'s harbours.'),
  c('Moldova', 'Europe', 'rail bus minibus', 'Trolleybuses, buses and rutiera minibuses in Chișinău, CFM trains, intercity buses.', 'Rutieras are frequent and cheap; pay the driver.'),
  c('Monaco', 'Europe', 'rail bus ferry', 'Compagnie des Autobus de Monaco buses, TER trains at Monaco-Monte-Carlo station, a harbour boat bus and public lifts.', 'Public lifts and escalators connect Monaco\'s hillside streets for free.'),
  c('Montenegro', 'Europe', 'rail bus ferry', 'Intercity buses, Bar–Podgorica railway (continuing to Belgrade), Kamenari–Lepetane ferry across the Bay of Kotor.', 'Buses are the most practical way to travel along the coast.'),
  c('Netherlands', 'Europe', 'metro tram rail bus ferry', 'NS trains, Amsterdam and Rotterdam metros, trams and buses, free ferries across the IJ in Amsterdam.', 'Check in and out with a contactless bank card (OVpay) on most transport.'),
  c('North Macedonia', 'Europe', 'rail bus', 'Skopje city buses, intercity buses, limited passenger trains.', 'Intercity buses are more frequent than trains.'),
  c('Norway', 'Europe', 'metro tram rail bus ferry', 'Vy trains including the Bergen Line, Oslo Metro and trams, Flytoget airport express, coastal ferries and Hurtigruten ships.', 'Buy Oslo tickets in the Ruter app; fjord ferries rarely need booking for foot passengers.'),
  c('Poland', 'Europe', 'metro tram rail bus', 'PKP Intercity trains, Warsaw Metro, trams in most cities, regional trains and buses.', 'The Jakdojade app plans routes and sells tickets in many cities.'),
  c('Portugal', 'Europe', 'metro tram rail bus ferry', 'CP trains including Alfa Pendular, Lisbon Metro and historic trams, Porto Metro, ferries across the Tagus.', 'Use a Navegante card in Lisbon and an Andante card in Porto.'),
  c('Romania', 'Europe', 'metro tram rail bus minibus', 'CFR Călători trains, Bucharest Metro, trams and buses, intercity microbuses.', 'Contactless bank cards work on Bucharest public transport.'),
  c('Russia', 'Europe', 'metro tram rail bus', 'Moscow Metro and central ring railway, St Petersburg Metro, Sapsan high-speed trains, the Trans-Siberian Railway.', ADVISORY + ' Foreign bank cards generally do not work.'),
  c('San Marino', 'Europe', 'bus cable', 'Bus service from Rimini, local buses, and the Borgo Maggiore–City of San Marino cable car.', 'Take the train to Rimini, then the bus up to San Marino.'),
  c('Serbia', 'Europe', 'tram rail bus', 'Belgrade buses, trams and trolleybuses, Soko high-speed trains (Belgrade–Novi Sad–Subotica), intercity buses.', 'Buy Soko tickets in advance; they are popular at weekends.'),
  c('Slovakia', 'Europe', 'tram rail bus', 'ZSSK and RegioJet trains, Bratislava trams, trolleybuses and buses, Košice trams.', 'Buy Bratislava tickets in the IDS BK app or at machines.'),
  c('Slovenia', 'Europe', 'rail bus', 'Ljubljana city buses, Slovenian Railways trains, intercity coaches.', 'Ljubljana city buses do not take cash — get an Urbana card.'),
  c('Spain', 'Europe', 'metro tram rail bus ferry', 'Renfe AVE, Iryo and Ouigo high-speed trains, metros in Madrid, Barcelona, Valencia, Bilbao, Seville and more, Cercanías commuter rail, ferries to the Balearic and Canary Islands.', 'Book high-speed trains early; compare Renfe, Iryo and Ouigo prices.'),
  c('Sweden', 'Europe', 'metro tram rail bus ferry', 'SJ trains, Stockholm tunnelbana, commuter trains and archipelago boats, Gothenburg trams.', 'Most transport is cashless; buy tickets in the SL or Västtrafik apps.'),
  c('Switzerland', 'Europe', 'tram rail bus ferry cable', 'SBB trains, PostBus, trams in major cities, lake boats and mountain railways.', 'A Swiss Travel Pass or Half Fare Card can save a lot on longer trips.'),
  c('Ukraine', 'Europe', 'metro tram rail bus minibus', 'Ukrzaliznytsia trains, Kyiv, Kharkiv and Dnipro metros, trams, trolleybuses and marshrutkas.', ADVISORY),
  c('United Kingdom', 'Europe', 'metro tram rail bus ferry', 'National Rail, London Underground, Overground, Elizabeth line and buses, Glasgow Subway, Tyne and Wear Metro, trams in Manchester, Edinburgh and other cities, intercity coaches, ferries.', 'Tap in with a contactless card in London; book rail tickets in advance for lower fares.'),
  c('Vatican City', 'Europe', 'metro bus', 'No internal public transport; reached via Rome Metro Line A (Ottaviano or Cipro) and Rome buses.', 'Walk from Ottaviano station to St Peter\'s Square in about 10 minutes.'),

  // ── North America ─────────────────────────────────────────────────────────
  c('Antigua and Barbuda', 'North America', 'minibus ferry', 'Private minibuses from St John\'s bus stations; ferry between Antigua and Barbuda.', 'Taxis use fixed published fares; confirm the price before departure.'),
  c('Bahamas', 'North America', 'minibus ferry', 'Jitney minibuses in Nassau, water taxis, ferries and mail boats between islands.', 'Jitneys stop running in the early evening.'),
  c('Barbados', 'North America', 'bus minibus', 'Blue Transport Board buses, yellow private buses and white ZR vans on island routes.', 'Fares are flat; Transport Board buses need exact change.'),
  c('Belize', 'North America', 'bus ferry', 'Buses (often converted school buses) between towns, water taxis to Caye Caulker and San Pedro.', 'Express buses make fewer stops on the main highways.'),
  c('Canada', 'North America', 'metro tram rail bus ferry', 'VIA Rail, Toronto TTC subway and streetcars, Montréal Métro and REM, Vancouver SkyTrain and SeaBus, Ottawa O-Train, Calgary and Edmonton LRT, BC Ferries.', 'Use PRESTO in Toronto/Ottawa, OPUS in Montréal and Compass or contactless in Vancouver.'),
  c('Costa Rica', 'North America', 'rail bus ferry', 'Public buses between towns from San José terminals, commuter trains in the Central Valley, ferries across the Gulf of Nicoya.', 'Each destination has its own bus company and terminal in San José; check before going.'),
  c('Cuba', 'North America', 'rail bus minibus', 'Víazul coaches for visitors, local guaguas, shared colectivo taxis, limited trains.', 'Fuel shortages can disrupt services; book Víazul seats ahead.'),
  c('Dominica', 'North America', 'minibus', 'Private minibuses on main roads from Roseau.', 'Minibuses stop running early and rarely operate on Sundays.'),
  c('Dominican Republic', 'North America', 'metro bus minibus moto cable', 'Santo Domingo Metro and cable car, guaguas, carros públicos (shared cars), motoconchos, intercity coaches.', 'Intercity coaches (e.g. Caribe Tours, Metro Tours) are comfortable and cheap.'),
  c('El Salvador', 'North America', 'bus minibus', 'Buses and microbuses in and between cities, intercity coaches.', 'Ride-hailing apps are a convenient option in San Salvador.'),
  c('Grenada', 'North America', 'minibus ferry', 'Numbered private minibus routes from St George\'s, water taxis, ferry to Carriacou.', 'Tell the conductor where you want to get off.'),
  c('Guatemala', 'North America', 'bus minibus ferry', 'Camionetas ("chicken buses"), Transmetro in Guatemala City, tourist shuttles, lanchas on Lake Atitlán.', 'Tourist shuttles are more comfortable between Antigua, Atitlán and Flores.'),
  c('Haiti', 'North America', 'bus minibus', 'Brightly painted tap-tap shared buses and pickups.', ADVISORY),
  c('Honduras', 'North America', 'bus minibus ferry', 'Buses and colectivos, first-class intercity coaches, ferries to Roatán and Utila.', 'First-class coach companies are safer for long-distance trips.'),
  c('Jamaica', 'North America', 'bus minibus', 'JUTC buses in Kingston, Knutsford Express coaches, route taxis and minibuses.', 'Use licensed route taxis, which carry red PPV licence plates.'),
  c('Mexico', 'North America', 'metro tram rail bus minibus cable', 'Mexico City Metro, Metrobús, Cablebús and Tren Suburbano; Monterrey and Guadalajara rail lines; Tren Maya; first-class coaches (ADO, ETN, Primera Plus); colectivos.', 'Get a Mexico City integrated mobility card; first-class buses are comfortable for long trips.'),
  c('Nicaragua', 'North America', 'bus minibus ferry', 'Chicken buses, express microbuses, colectivos, ferries to Ometepe and the Corn Islands.', 'Express microbuses are faster than local buses for a small premium.'),
  c('Panama', 'North America', 'metro rail bus ferry', 'Panama Metro, MetroBus, Panama Canal Railway (Panama City–Colón), intercity buses from Albrook terminal, ferry to Taboga Island.', 'One rechargeable card covers the Metro and MetroBus.'),
  c('Saint Kitts and Nevis', 'North America', 'minibus ferry', 'Private minibuses on main roads, passenger and car ferries between St Kitts and Nevis.', 'Minibuses are privately run and cheap; ferries between St Kitts and Nevis run several times a day.'),
  c('Saint Lucia', 'North America', 'minibus ferry', 'Private minibuses on numbered routes, water taxis along the coast.', 'Minibuses are cheap and frequent on main routes; tell the driver where to stop.'),
  c('Saint Vincent and the Grenadines', 'North America', 'minibus ferry', 'Minibus "vans" on St Vincent, ferries to Bequia and the other Grenadines.', 'Ferries to Bequia run several times a day.'),
  c('Trinidad and Tobago', 'North America', 'bus minibus ferry', 'PTSC buses, colour-coded maxi taxis, route taxis, the Port of Spain–San Fernando water taxi, inter-island ferry to Tobago.', 'Book the Tobago ferry ahead at weekends and holidays.'),
  c('United States', 'North America', 'metro tram rail bus ferry', 'Amtrak trains; subways in New York, Washington DC, Chicago, Boston and the Bay Area; light rail in many cities; Greyhound and FlixBus coaches; city ferries.', 'Tap a contactless card on New York\'s OMNY; many areas are car-dependent, so plan ahead.'),

  // ── South America ─────────────────────────────────────────────────────────
  c('Argentina', 'South America', 'metro tram rail bus ferry', 'Buenos Aires Subte, colectivo buses and commuter trains, long-distance coaches with cama seats, ferries to Uruguay.', 'Buy a SUBE card for Buenos Aires buses, Subte and trains.'),
  c('Bolivia', 'South America', 'rail bus minibus cable', 'Mi Teleférico cable cars in La Paz and El Alto, minibuses and trufis, long-distance buses, trains from Oruro to Uyuni.', 'The cable cars are the fastest way across La Paz and have great views.'),
  c('Brazil', 'South America', 'metro tram rail bus ferry', 'Metros in São Paulo, Rio, Brasília, Belo Horizonte and other cities, São Paulo commuter trains, Rio BRT and VLT, an extensive intercity bus network, Rio–Niterói ferry.', 'Contactless cards are accepted on many urban systems; Uber and 99 are widely used.'),
  c('Chile', 'South America', 'metro rail bus ferry', 'Santiago Metro and Red buses, EFE trains, Valparaíso Merval, long-distance coaches, ferries in Patagonia.', 'Get a bip! card for Santiago transit.'),
  c('Colombia', 'South America', 'metro tram bus minibus cable', 'Medellín Metro and Metrocable, Bogotá TransMilenio, Cali MIO, intercity buses and colectivos.', 'Buy a Cívica card in Medellín and a TuLlave card in Bogotá.'),
  c('Ecuador', 'South America', 'metro tram bus ferry', 'Quito Metro, Trolebús and Ecovía, Cuenca tram, intercity buses, Galápagos inter-island boats.', 'Intercity buses are frequent and cheap from city terminals.'),
  c('Guyana', 'South America', 'minibus ferry', 'Numbered minibus routes from Georgetown, speedboats and river ferries.', 'Minibuses are fast and cheap; travel by day.'),
  c('Paraguay', 'South America', 'bus', 'City buses in Asunción and intercity buses from the Terminal de Ómnibus.', 'Ride-hailing apps (Bolt, Uber) are useful in Asunción.'),
  c('Peru', 'South America', 'metro rail bus minibus', 'Lima Metro, Metropolitano BRT, combis and colectivos, PeruRail and Inca Rail to Machu Picchu, intercity coaches.', 'Book Machu Picchu trains well in advance; use reputable coach companies at night.'),
  c('Suriname', 'South America', 'minibus ferry', 'Private minibuses on lettered routes from Paramaribo, boats into the interior.', 'Minibuses stop running early in the evening.'),
  c('Uruguay', 'South America', 'bus ferry', 'Montevideo buses, intercity coaches from Tres Cruces terminal, ferries to Buenos Aires.', 'Buquebus and Colonia Express ferries link Montevideo and Colonia to Buenos Aires.'),
  c('Venezuela', 'South America', 'metro bus minibus cable', 'Caracas Metro and Metrocable, buses and por puesto shared minibuses.', ADVISORY),

  // ── Oceania ───────────────────────────────────────────────────────────────
  c('Australia', 'Oceania', 'metro tram rail bus ferry', 'Sydney trains, Metro, light rail and ferries, Melbourne trams and trains, Brisbane and Perth trains, Adelaide trams, long-distance trains such as The Ghan, intercity coaches.', 'Tap a contactless card in Sydney; Melbourne uses myki and has a Free Tram Zone in the CBD.'),
  c('Fiji', 'Oceania', 'bus minibus ferry', 'Buses and minibuses on Viti Levu and Vanua Levu, ferries to outer islands including the Yasawas.', 'Local buses are cheap; express buses link Nadi and Suva.'),
  c('Kiribati', 'Oceania', 'minibus ferry', 'Minibuses along South Tarawa\'s main road, boats to outer islands.', 'Flag down minibuses anywhere along the road.'),
  c('Marshall Islands', 'Oceania', 'minibus ferry', 'Shared taxis along the main road in Majuro, boats to outer atolls.', 'Shared taxis are cheap and plentiful in Majuro.'),
  c('Micronesia', 'Oceania', 'minibus ferry', 'Taxis are the main local transport on each island; boats link islands within each state.', 'Inter-state travel is mostly by air.'),
  c('Nauru', 'Oceania', 'bus', 'Limited bus service is reported; the ring road can also be covered by taxi or hired car.', 'Check bus availability locally and arrange transport through your accommodation.'),
  c('New Zealand', 'Oceania', 'rail bus ferry cable', 'Auckland trains, buses and ferries, Wellington Metlink trains and Cable Car, InterCity coaches, scenic KiwiRail trains, Cook Strait ferries.', 'Use contactless or an AT HOP card in Auckland; book Interislander/Bluebridge ferries ahead.'),
  c('Palau', 'Oceania', 'ferry', 'Taxis and hired cars on Koror and Babeldaob; boats to the Rock Islands.', 'There is no regular public bus network; arrange transfers with hotels or tour operators.'),
  c('Papua New Guinea', 'Oceania', 'bus minibus ferry', 'PMV (public motor vehicle) minibuses and trucks, coastal boats; flights connect most regions.', ADVISORY),
  c('Samoa', 'Oceania', 'bus ferry', 'Colourful local buses on Upolu and Savai\'i, ferry between Mulifanua and Salelologa.', 'Buses rarely run on Sundays.'),
  c('Solomon Islands', 'Oceania', 'minibus ferry', 'Minibuses in Honiara, passenger ships and boats between islands.', 'Inter-island ship schedules change often; confirm locally.'),
  c('Tonga', 'Oceania', 'bus ferry', 'Limited buses and taxis on Tongatapu, ferries to \'Eua, Ha\'apai and Vava\'u.', 'Almost nothing runs on Sundays.'),
  c('Tuvalu', 'Oceania', 'ferry', 'Motorbike hire on Funafuti and government ships to the outer islands.', 'Ship schedules are infrequent; confirm sailings locally.'),
  c('Vanuatu', 'Oceania', 'minibus ferry', 'Minibuses with "B" plates in Port Vila and Luganville, boats and flights between islands.', 'Agree on the fare before travelling outside town.'),
];

/** Normalise text for accent- and case-insensitive search */
function normalise(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Filter countries by region, transport mode, free-text query and exact country.
 * @param {Array} data
 * @param {{query?: string, region?: string, mode?: string, country?: string}} filters
 */
function filterCountries(data, { query = '', region = 'All', mode = 'All', country } = {}) {
  const q = normalise(query);
  const exactCountry = country === undefined ? undefined : normalise(country);
  return data.filter((entry) => {
    if (region !== 'All' && entry.region !== region) return false;
    if (mode !== 'All' && !entry.modes.includes(mode)) return false;
    if (exactCountry !== undefined && normalise(entry.name) !== exactCountry) return false;
    if (!q) return true;
    const modes = entry.modes.map((key) => `${key} ${MODES[key].label}`).join(' ');
    return normalise(`${entry.name} ${entry.highlights} ${modes}`).includes(q);
  });
}

/** Build a Google Maps transit search link for a country */
function mapsLink(country) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`public transport ${country}`)}`;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Render a single country card (uses textContent only — no HTML injection) */
function renderCard(entry) {
  const card = el('article', 'country-card');
  card.dataset.country = entry.name;

  const head = el('div', 'country-head');
  head.appendChild(el('h3', 'country-name', entry.name));
  head.appendChild(el('span', 'region-tag', entry.region));
  card.appendChild(head);

  const modes = el('ul', 'mode-list');
  modes.setAttribute('aria-label', 'Available transport');
  entry.modes.forEach((key) => {
    const mode = MODES[key];
    const li = el('li', 'mode-chip', `${mode.icon} ${mode.label}`);
    li.dataset.mode = key;
    modes.appendChild(li);
  });
  card.appendChild(modes);

  card.appendChild(el('p', 'country-highlights', entry.highlights));

  const tip = el('p', 'country-tip');
  tip.appendChild(el('strong', null, 'Tip: '));
  tip.appendChild(document.createTextNode(entry.tip));
  card.appendChild(tip);

  const link = el('a', 'country-link', 'Search routes on Google Maps ↗');
  link.href = mapsLink(entry.name);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  card.appendChild(link);

  return card;
}

/** Look up the transport entry for a country name (or undefined) */
function getTransportInfo(country) {
  return TRANSPORT_DATA.find((entry) => entry.name === country);
}

/**
 * Fill a details-pane box (e.g. the country dialog on Tito's Travel Map)
 * with a compact public transport summary for one country.
 * @param {HTMLElement} container
 * @param {string} country
 * @param {string} [guideHref] link to the full guide page
 */
function renderTransportSummary(container, country, guideHref = 'public-transport.html') {
  const entry = getTransportInfo(country);
  const children = [el('strong', null, 'Public transport')];

  if (entry) {
    const modes = el('ul', 'mode-list');
    modes.setAttribute('aria-label', 'Available transport');
    entry.modes.forEach((key) => {
      const mode = MODES[key];
      const li = el('li', 'mode-chip', `${mode.icon} ${mode.label}`);
      li.dataset.mode = key;
      modes.appendChild(li);
    });
    children.push(modes);
    children.push(el('p', 'transport-highlights', entry.highlights));
    const tip = el('p', 'transport-tip');
    tip.appendChild(el('strong', null, 'Tip: '));
    tip.appendChild(document.createTextNode(entry.tip));
    children.push(tip);
  } else {
    children.push(el('p', 'transport-highlights', 'There is no public transport information for this destination.'));
  }

  const links = el('div', 'city-links');
  const maps = el('a', 'city-link', 'Search routes on Google Maps');
  maps.href = mapsLink(country);
  maps.target = '_blank';
  maps.rel = 'noopener noreferrer';
  links.appendChild(maps);
  if (entry) {
    const guide = el('a', 'city-link', 'Open the full transport guide');
    guide.href = guideHref;
    links.appendChild(guide);
  }
  children.push(links);

  container.replaceChildren(...children);
}

/** Describe when the selected region (or every region) was last verified. */
function freshnessText(region = 'All', dates = REGION_LAST_VERIFIED) {
  const regions = region === 'All' ? REGIONS : [region];
  return `Last verified — ${regions.map((name) => `${name}: ${dates[name] || 'not yet verified'}`).join(' · ')}`;
}

function initTransportPage(doc = document) {
  const grid = doc.getElementById('countryGrid');
  if (!grid) return;
  const search = doc.getElementById('countrySearch');
  const regionSelect = doc.getElementById('regionFilter');
  const modeSelect = doc.getElementById('modeFilter');
  const count = doc.getElementById('resultCount');
  const empty = doc.getElementById('emptyState');
  const freshness = doc.getElementById('regionFreshness');
  const sorted = [...TRANSPORT_DATA].sort((a, b) => a.name.localeCompare(b.name));
  const params = new URLSearchParams(doc.defaultView.location.search);
  let exactCountry = params.has('country') ? params.get('country') : undefined;

  REGIONS.forEach((region) => {
    const option = el('option', null, region);
    option.value = region;
    regionSelect.appendChild(option);
  });
  Object.entries(MODES).forEach(([key, mode]) => {
    const option = el('option', null, `${mode.icon} ${mode.label}`);
    option.value = key;
    modeSelect.appendChild(option);
  });

  function update() {
    const results = filterCountries(sorted, {
      query: search.value,
      region: regionSelect.value,
      mode: modeSelect.value,
      country: exactCountry,
    });
    grid.replaceChildren(...results.map(renderCard));
    count.textContent = `${results.length} of ${sorted.length} countries`;
    empty.hidden = results.length > 0;
    if (freshness) freshness.textContent = freshnessText(regionSelect.value);
  }

  search.addEventListener('input', () => {
    exactCountry = undefined;
    update();
  });
  regionSelect.addEventListener('change', update);
  modeSelect.addEventListener('change', update);
  search.value = exactCountry === undefined ? params.get('q') || '' : exactCountry;
  update();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initTransportPage());
  } else {
    initTransportPage();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    MODES,
    REGIONS,
    REGION_LAST_VERIFIED,
    TRANSPORT_DATA,
    freshnessText,
    normalise,
    filterCountries,
    mapsLink,
    renderCard,
    getTransportInfo,
    renderTransportSummary,
    initTransportPage,
  };
}
