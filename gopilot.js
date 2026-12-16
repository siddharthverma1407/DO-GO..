/* =====================================================================
   GoPilot — the DO&GO AI assistant
   ---------------------------------------------------------------------
   Drop-in widget: one <script src="gopilot.js" defer></script> per page.
   • Runs fully in the browser (no API key needed).
   • Knows DO&GO's pages, pricing, steps and policies.
   • Live lookups: products & recipes (DummyJSON) and weather (Open-Meteo).
   • Optional: connect a real LLM backend, see GOPILOT_CONFIG below.

   OPTIONAL CONFIG (put BEFORE this script tag):
     <script>
       window.GOPILOT_CONFIG = {
         apiEndpoint: "https://your-server.com/api/gopilot"
         // POST {message, history, page}  ->  {reply: "text"}
       };
     </script>
   ===================================================================== */
(function () {
  "use strict";
  if (window.__gopilotLoaded) return;
  window.__gopilotLoaded = true;

  var CFG = Object.assign({ name: "GoPilot", apiEndpoint: null }, window.GOPILOT_CONFIG || {});
  var SCRIPT = document.currentScript;
  var BASE = SCRIPT && SCRIPT.src ? SCRIPT.src.replace(/[^\/]*(\?.*)?$/, "") : "";
  var LOGO = BASE + "gopilot-logo.svg";

  /* ------------------------------ helpers ------------------------------ */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function store(kind, key, val) {
    try {
      var s = window[kind];
      if (val === undefined) return s.getItem(key);
      s.setItem(key, val);
    } catch (e) { return null; }
  }
  function rupees(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  var PAGE = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  var PAGE_KEY = PAGE.replace(".html", "") || "index";
  var PAGES = {
    home: ["index.html", "Home"],
    services: ["services.html", "All Services"],
    ride: ["ride.html", "GO Ride"],
    eat: ["eat.html", "GO Eat"],
    shop: ["shop.html", "GO Shop"],
    trip: ["trip.html", "GO Trip"],
    about: ["about.html", "About DO&GO"],
    signup: ["signup.html", "Create Account"]
  };
  function link(key) { return { label: PAGES[key][1] + " →", href: BASE + PAGES[key][0] }; }

  function firstName() {
    var n = store("sessionStorage", "loggedInUser");
    return n ? String(n).trim().split(/\s+/)[0] : "";
  }

  /* ------------------------- knowledge base ---------------------------- */
  var RIDES = [
    { n: "GO Bike", seats: 1, rate: 8, note: "quick solo rides" },
    { n: "GO Mini", seats: 4, rate: 12, note: "everyday travel" },
    { n: "GO Sedan", seats: 4, rate: 16, note: "extra comfort" },
    { n: "GO SUV", seats: 6, rate: 22, note: "spacious, for groups" }
  ];
  function rideFare(km, rate) { return Math.max(50, Math.round(50 + km * rate)); }

  var DEMO_NOTE = "Heads-up: DO&GO is a **front-end prototype**, so rides, orders and payments are simulated demos, not real bookings.";

  var KB = {
    greet: function () {
      var n = firstName();
      return { text: pick([
        "Hi" + (n ? " " + n : "") + "! 👋 I'm **GoPilot**, your DO&GO guide. Ask me about rides, food, shopping, trips, pricing or how anything on the site works.",
        "Hello" + (n ? " " + n : "") + "! ✨ GoPilot here. What would you like to explore on DO&GO today?"
      ]), chips: ["What can DO&GO do?", "Show me pricing", "How do I book a ride?"] };
    },
    thanks: function () {
      return { text: pick(["You're welcome! 😊 Anything else I can help with?", "Happy to help! Ask me anything else about DO&GO."]) };
    },
    bye: function () {
      return { text: "See you soon! Safe travels and happy exploring. ✨" };
    },
    who: function () {
      return { text: "I'm **GoPilot** ✦ — the AI assistant for DO&GO.\n\nI can help you with:\n- **Services:** GO Ride, GO Eat, GO Shop and GO Trip\n- **Pricing & fees:** I can even calculate a fare or an order total\n- **Step-by-step help:** booking, ordering, checkout, planning a trip\n- **Live lookups:** find products, recipes, or the weather for any city\n- **Account, payments & policies**\n\nTry: *\"fare for 12 km on a sedan\"*, *\"find headphones\"* or *\"weather in Goa\"*.",
        chips: ["Fare for 12 km", "Find a pasta recipe", "Weather in Goa"] };
    },
    about: function () {
      return { text: "**DO&GO** is an *everything-app* concept — rides, food, shopping and travel in one connected place. 🌍\n\n- **Mission:** make life simpler by bringing everyday services together on one accessible platform.\n- **Vision:** a connected world where people can discover, explore and experience more.\n- **Tagline:** *Move · Live · Discover* — \"Your World. Your Way.\"\n\n" + DEMO_NOTE,
        actions: [link("about"), link("services")] };
    },
    services: function () {
      return { text: "DO&GO has **four worlds** in one platform:\n\n- 🚗 **GO Ride** — pick a vehicle, set pickup & destination, get a route and fare estimate.\n- 🍔 **GO Eat** — browse dishes by cuisine, add to cart, confirm delivery on a map.\n- 🛍️ **GO Shop** — search products, wishlist, cart and checkout.\n- ✈️ **GO Trip** — plan a trip with a map, weather, budget calculator and checklist.\n\nWhich one would you like to know more about?",
        actions: [link("ride"), link("eat"), link("shop"), link("trip")] };
    },
    pricing: function () {
      return { text: "Here's the full price picture (all **demo estimates**, not commercial quotes):\n\n**🚗 GO Ride** — per km, minimum ₹50\n- Bike ₹8 · Mini ₹12 · Sedan ₹16 · SUV ₹22\n- Fare ≈ ₹50 + (distance × rate)\n\n**🍔 GO Eat**\n- Delivery ₹30 · Platform fee ₹5 · Tax 5% on food total\n\n**🛍️ GO Shop** (USD, from sample catalogue)\n- Shipping $4.99 · Platform fee $1.00\n\n**✈️ GO Trip** — free planner; you enter your own hotel, food, transport and activity costs.\n\nTell me a distance or an order amount and I'll calculate it for you.",
        chips: ["Fare for 10 km on a mini", "Bill for a ₹400 food order"] };
    },
    account: function () {
      return { text: "**Creating an account** is quick:\n\n1. Open **Create Account** and fill in full name, email, mobile number and password.\n2. Confirm the password and tick *I agree to the Terms and Conditions*.\n3. Press **Create Account**, then use the **Login** tab with your email and password.\n\nAfter login you'll see your name in the header, with a **Logout** option.\n\n🔒 In this prototype, accounts are saved only in *your own browser* — please don't reuse a real password.",
        actions: [link("signup")] };
    },
    payment: function () {
      return { text: "**Payments** in this prototype are simulated:\n\n- GO Shop offers *Cash on Delivery (Demo)*; *Online Payment* is shown but **not enabled**.\n- GO Eat and GO Ride don't take any real payment either.\n- No card details are collected, and no real money moves.\n\nWhen DO&GO goes live, a real payment gateway would be connected." };
    },
    demo: function () {
      return { text: "Good question! DO&GO is currently a **front-end demonstration**:\n\n- Ride bookings, drivers, tracking and ratings are **simulated** (no real driver is dispatched).\n- Food and shop orders are **demo orders** — nothing is actually delivered or charged.\n- Prices are sample estimates, not commercial quotes.\n\nIt's built to show how a connected everything-app can look and feel." };
    },
    contact: function () {
      return { text: "You can reach the team through the **Contact DO&GO** button on the About page. 📬\n\nNote: the official business contact details haven't been added to the site yet, so for now I can't give you a phone number or email — I don't want to invent one!",
        actions: [link("about")] };
    },
    privacy: function () {
      return { text: "**Privacy & data:**\n\n- Account details are stored locally in *your browser* (not on a server).\n- Location is used only if you tap *Use my current location*, and your browser asks permission first.\n- Maps and routes use public services (OpenStreetMap / OSRM); weather uses Open-Meteo.\n\nBecause it's a prototype, avoid entering sensitive real-world information." };
    },
    tech: function () {
      return { text: "**Under the hood** 🛠️\n\n- **Maps:** OpenStreetMap + Leaflet\n- **Routes:** OSRM public routing\n- **Weather & geocoding:** Open-Meteo\n- **Products & recipes:** DummyJSON sample data\n- **Design:** deep green & gold premium theme, DM Sans + Playfair Display\n\nNo API keys are embedded in the project." };
    },
    offers: function () {
      return { text: "There are **no coupons, discounts or loyalty offers** in the current prototype. Prices shown are straightforward sample estimates.\n\nRefunds and cancellations aren't needed either, since no real orders or payments are processed." };
    },
    cities: function () {
      return { text: "As a prototype, DO&GO doesn't operate in specific cities yet. 🌆 The ride demo estimates routes anywhere OpenStreetMap covers, and GO Trip can look up the weather for any city worldwide." };
    },
    tracking: function () {
      return { text: "Tracking is **simulated** in the demo:\n\n- **GO Ride:** a moving marker shows demo progress on the map.\n- **GO Eat:** the order journey shows *Placed → Preparing → Out for delivery → Delivered* as an illustration.\n\nLive tracking would need a connected driver / restaurant system." };
    },
    siteguide: function () {
      return { text: "**Getting around DO&GO** 🧭\n\n- **Home** — overview of the four worlds\n- **Services** — GO Ride, Eat, Shop, Trip\n- **About** — our story, mission and contact\n- **Create Account** — sign up / log in\n\nPick a service and I'll walk you through it step by step.",
        actions: [link("home"), link("services"), link("about")] };
    },
    help: function () {
      return KB.who();
    }
  };

  /* service × topic answers */
  var SVC = {
    ride: {
      info: { text: "🚗 **GO Ride** gets you from A to B with a route and fare estimate.\n\n**Vehicles**\n- 🏍️ GO Bike — 1 passenger, ₹8/km\n- 🚗 GO Mini — 4 passengers, ₹12/km\n- 🚘 GO Sedan — 4 passengers, ₹16/km\n- 🚙 GO SUV — 6 passengers, ₹22/km\n\nMinimum fare is ₹50 on every vehicle. " + "Routes are drawn on a live map.", actions: [link("ride")], chips: ["How do I book a ride?", "Fare for 10 km"] },
      how: { text: "**Booking a ride — 6 simple steps**\n\n1. **Ride** — choose Bike, Mini, Sedan or SUV.\n2. **Location** — enter pickup and destination (or tap *Use my current location*), then *Find route and fare*.\n3. **Confirm** — review vehicle, estimated fare, distance and time, then confirm.\n4. **Driver** — a demo driver is assigned with vehicle details.\n5. **Journey** — watch the simulated trip on the map.\n6. **Rating** — rate your driver and leave feedback.\n\n" + DEMO_NOTE, actions: [link("ride")] },
      price: { text: "**GO Ride pricing** (demo)\n\n- GO Bike ₹8/km · GO Mini ₹12/km\n- GO Sedan ₹16/km · GO SUV ₹22/km\n- **Minimum fare ₹50**\n- Estimated fare ≈ **₹50 + distance × rate**\n\nGive me a distance, e.g. *\"fare for 15 km on a mini\"*, and I'll work it out.", chips: ["Fare for 15 km on a mini", "Fare for 8 km"] }
    },
    eat: {
      info: { text: "🍔 **GO Eat** lets you explore dishes, build a cart and confirm a delivery address on a map.\n\n**Categories:** All Food · Indian · Italian · Asian · American · Desserts\n\nYou can search the menu, add favourites, and see a clear bill before placing your (demo) order.", actions: [link("eat")], chips: ["How do I order food?", "Find a pasta recipe"] },
      how: { text: "**Ordering food — 4 steps**\n\n1. **Explore Food** — search or pick a cuisine, add dishes to your cart.\n2. **Address** — enter name, mobile, full address and type (Home / Work / Other). Tap *Find Address on Map* or *Use My Current Location*; you can drag the pin to adjust.\n3. **Review** — check your items, delivery details and bill.\n4. **Confirmation** — you get an Order ID and an order journey.\n\n" + DEMO_NOTE, actions: [link("eat")] },
      price: { text: "**GO Eat bill** (demo)\n\n- Food total — sum of your dishes\n- Delivery fee — **₹30**\n- Platform fee — **₹5**\n- Estimated tax — **5%** of the food total\n\nTell me your food total (e.g. *\"bill for ₹450 order\"*) and I'll calculate the grand total.", chips: ["Bill for a ₹450 order"] }
    },
    shop: {
      info: { text: "🛍️ **GO Shop** is a searchable catalogue of sample products.\n\n- Search by name and browse by **category**\n- **Sort** by Recommended, Price (low/high), Top Rated or Name A–Z\n- Save favourites to your **❤️ Wishlist**\n- Add to **🛒 Cart** and check out", actions: [link("shop")], chips: ["How does checkout work?", "Show me laptops"] },
      how: { text: "**Shopping on GO Shop**\n\n1. **Search or browse** — type a product or pick a category, then sort the results.\n2. **Save or add** — tap ❤️ to wishlist, or add to cart.\n3. **Review cart** — change quantities and check the Order Summary.\n4. **Checkout** — enter name, email, mobile and delivery address, choose *Cash on Delivery (Demo)*, and place the demo order.\n\n" + DEMO_NOTE, actions: [link("shop")] },
      price: { text: "**GO Shop pricing** (demo)\n\n- Product prices are shown in **USD**, from the sample catalogue.\n- Shipping fee — **$4.99** (when the cart has items)\n- Platform fee — **$1.00**\n- Total = subtotal + shipping + platform fee\n\nTell me a subtotal like *\"total for $60 cart\"* and I'll add it up.", chips: ["Total for a $60 cart"] }
    },
    trip: {
      info: { text: "✈️ **GO Trip** is your personal travel planner.\n\n- Enter destination, travellers, dates, travel style and budget\n- See the destination on a **map** with live **weather**\n- Get a **trip overview**, a **budget calculator** and a **travel checklist**\n\nTravel styles: Adventure · Family · Romantic · Solo · Business · Relaxation.", actions: [link("trip")], chips: ["Weather in Goa", "Packing checklist"] },
      how: { text: "**Planning a trip**\n\n1. Enter **destination city**, number of travellers, departure & return dates, travel style and budget per person (₹).\n2. Press **Explore Destination** — the map, weather and overview fill in.\n3. Use the **Budget calculator**: hotel cost/night, food per person/day, transport, activities & shopping.\n4. Tick off the **Travel Checklist**.", actions: [link("trip")] },
      price: { text: "GO Trip is a **free planner** — there's nothing to pay. 🎉\n\nIts **budget calculator** uses your own numbers:\n- Hotel cost per night\n- Food per person per day\n- Transport\n- Activities & shopping\n\nIt adds them up for your trip dates and travellers so you can see the total.", actions: [link("trip")] },
      checklist: { text: "**🎒 GO Trip checklist**\n\n- Valid ID / Passport\n- Hotel reservations\n- Travel tickets\n- Clothes & essentials\n- Phone charger\n- Medicines & first aid\n- Cash & bank cards" }
    }
  };

  var CHIPS = {
    home: ["What can DO&GO do?", "Show me pricing", "How do I book a ride?", "Find me a product"],
    index: null, services: null,
    ride: ["How do I book a ride?", "Vehicle options", "Fare for 12 km on a sedan"],
    eat: ["How do I order food?", "How are fees calculated?", "Find a pasta recipe"],
    shop: ["Show me laptops", "Shipping & fees", "How does checkout work?"],
    trip: ["Weather in Goa", "How is the budget calculated?", "Packing checklist"],
    signup: ["How do I create an account?", "Is my data safe?", "What can DO&GO do?"],
    about: ["What is DO&GO?", "How can I contact the team?", "What's the technology?"]
  };
  CHIPS.index = CHIPS.home; CHIPS.services = CHIPS.home;

  /* ----------------------------- NLU engine ---------------------------- */
  function norm(s) {
    return " " + String(s).toLowerCase().replace(/do\s*&\s*go|do and go|dogo/g, "dogo").replace(/[^a-z0-9₹$.\s]/g, " ").replace(/\s+/g, " ").trim() + " ";
  }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    var i, j, prev = [], cur;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++)
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  /* score how many keywords hit (exact word/phrase = 2, typo-tolerant word = 1) */
  function score(text, words) {
    var t = norm(text), toks = t.trim().split(" "), s = 0;
    words.forEach(function (w) {
      if (w.indexOf(" ") > -1) { if (t.indexOf(" " + w + " ") > -1 || t.indexOf(w) > -1) s += 3; return; }
      if (t.indexOf(" " + w + " ") > -1 || t.indexOf(" " + w + "s ") > -1) { s += 2; return; }
      if (w.length >= 5) for (var i = 0; i < toks.length; i++) if (toks[i].length >= 5 && lev(toks[i], w) <= 1) { s += 1; break; }
    });
    return s;
  }

  var GENERAL = [
    ["greet", ["hi", "hello", "hey", "hii", "namaste", "good morning", "good evening", "good afternoon", "hola"], 1],
    ["thanks", ["thanks", "thank you", "thx", "shukriya", "appreciate", "great help", "awesome"], 1],
    ["bye", ["bye", "goodbye", "see you", "good night", "cya"], 1],
    ["who", ["who are you", "your name", "what are you", "what can you do", "what do you do", "gopilot", "are you ai", "are you a bot", "are you real", "capabilities"], 3],
    ["help", ["help", "assist", "support me", "i need help"], 1],
    ["about", ["what is dogo", "about dogo", "about us", "company", "story", "mission", "vision", "who made", "who built", "tell me about dogo", "everything app", "tagline"], 3],
    ["services", ["services", "what can dogo do", "what does dogo offer", "features", "offerings", "four worlds", "what do you offer", "all services"], 3],
    ["pricing", ["pricing", "price list", "all prices", "how much does it cost", "rates", "charges", "fees", "cost of", "plans", "subscription", "show me pricing", "free to use", "is it free"], 3],
    ["account", ["sign up", "signup", "sign in", "log in", "login", "logout", "log out", "register", "create account", "account", "password", "forgot password", "membership", "profile"], 2],
    ["payment", ["payment", "pay", "upi", "card", "cash on delivery", "cod", "wallet", "net banking", "gateway", "credit card", "debit card"], 2],
    ["demo", ["real booking", "is it real", "demo", "prototype", "fake", "simulated", "genuine", "actually deliver", "legit", "working", "is this real", "production"], 2],
    ["contact", ["contact", "phone number", "email address", "customer care", "customer support", "helpline", "call you", "reach you", "talk to human", "talk to someone", "feedback", "complaint"], 2],
    ["privacy", ["privacy", "safe", "secure", "security", "data", "personal information", "location permission", "cookies", "terms", "trust"], 2],
    ["tech", ["technology", "tech stack", "built with", "api", "apis", "map data", "openstreetmap", "leaflet", "osrm", "open meteo", "dummyjson", "which language", "framework"], 2],
    ["offers", ["coupon", "discount", "offer", "promo", "cashback", "refund", "cancel", "cancellation", "return policy", "deal", "voucher"], 2],
    ["cities", ["which city", "which cities", "available in", "service area", "coverage", "locations available", "operate in", "available city", "country"], 3],
    ["tracking", ["track", "tracking", "where is my", "live location", "status of my order", "order status"], 2],
    ["siteguide", ["navigate", "site map", "sitemap", "menu", "how to use website", "how to use the site", "how to use this site", "how to use dogo", "how does this website work", "get started", "getting started", "user guide", "walkthrough", "tour"], 3]
  ];

  var SERVICE_WORDS = {
    ride: ["ride", "rides", "cab", "taxi", "bike", "auto", "sedan", "suv", "mini", "driver", "pickup", "destination", "vehicle", "commute", "fare", "per km", "uber", "ola", "kilometre", "kilometer", "go ride"],
    eat: ["eat", "food", "meal", "restaurant", "dish", "dishes", "menu", "delivery", "hungry", "cuisine", "indian", "italian", "asian", "american", "dessert", "breakfast", "lunch", "dinner", "order food", "go eat", "zomato", "swiggy"],
    shop: ["shop", "shopping", "product", "products", "cart", "wishlist", "buy", "checkout", "shipping", "catalogue", "catalog", "go shop", "amazon", "item", "items"],
    trip: ["trip", "travel", "destination", "weather", "itinerary", "hotel", "vacation", "holiday", "budget", "checklist", "packing", "traveller", "traveler", "tour", "go trip", "flight"]
  };
  var TOPIC_WORDS = {
    price: ["price", "pricing", "cost", "costs", "fare", "fee", "fees", "charge", "charges", "rate", "rates", "how much", "cheap", "expensive", "rupees", "bill", "tax", "total", "₹", "$", "affordable", "minimum"],
    how: ["how do i", "how to", "how can i", "how does", "steps", "step", "guide", "tutorial", "process", "procedure", "start", "use", "work", "place an order", "book", "booking", "order", "checkout", "plan", "explain"],
    info: ["what", "tell me", "about", "info", "information", "describe", "features", "options", "available", "types", "vehicles", "categories", "cuisines", "overview"]
  };

  function detectService(text) {
    var best = null, bestScore = 0, tie = false;
    Object.keys(SERVICE_WORDS).forEach(function (k) {
      var s = score(text, SERVICE_WORDS[k]);
      if (s > bestScore) { best = k; bestScore = s; tie = false; }
      else if (s === bestScore && s > 0) tie = true;
    });
    if (tie && PAGES[PAGE_KEY] && SERVICE_WORDS[PAGE_KEY]) return PAGE_KEY;
    return bestScore > 0 ? best : null;
  }
  function detectTopic(text) {
    var p = score(text, TOPIC_WORDS.price), h = score(text, TOPIC_WORDS.how), i = score(text, TOPIC_WORDS.info);
    if (p >= 2 && p >= h) return "price";
    if (h >= 2 && h >= i) return "how";
    if (i > 0 || h > 0) return "info";
    return null;
  }

  /* ------------------------ live data (public APIs) --------------------- */
  function getJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  var WMO = {
    0: ["Clear sky", "☀️"], 1: ["Mostly clear", "🌤️"], 2: ["Partly cloudy", "⛅"], 3: ["Overcast", "☁️"],
    45: ["Fog", "🌫️"], 48: ["Rime fog", "🌫️"], 51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Heavy drizzle", "🌧️"],
    61: ["Light rain", "🌧️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"], 71: ["Light snow", "🌨️"], 73: ["Snow", "❄️"], 75: ["Heavy snow", "❄️"],
    80: ["Rain showers", "🌦️"], 81: ["Rain showers", "🌦️"], 82: ["Violent showers", "⛈️"], 95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm, hail", "⛈️"], 99: ["Thunderstorm, hail", "⛈️"]
  };
  function wmo(c) { return WMO[c] || ["Mixed conditions", "🌡️"]; }

  function liveWeather(place) {
    return getJSON("https://geocoding-api.open-meteo.com/v1/search?count=1&name=" + encodeURIComponent(place)).then(function (g) {
      if (!g.results || !g.results.length) return { text: "I couldn't find a place called **" + esc(place) + "**. Could you check the spelling or try a nearby city?" };
      var r = g.results[0];
      var url = "https://api.open-meteo.com/v1/forecast?latitude=" + r.latitude + "&longitude=" + r.longitude +
        "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4";
      return getJSON(url).then(function (w) {
        var c = w.current, d = w.daily, cond = wmo(c.weather_code);
        var days = d.time.slice(1, 4).map(function (t, i) {
          var k = i + 1, dd = new Date(t + "T00:00:00");
          return { day: dd.toLocaleDateString("en-IN", { weekday: "short" }), icon: wmo(d.weather_code[k])[1], hi: Math.round(d.temperature_2m_max[k]), lo: Math.round(d.temperature_2m_min[k]) };
        });
        return {
          text: "Here's the weather for **" + esc(r.name) + (r.country ? ", " + esc(r.country) : "") + "** right now:",
          weather: { icon: cond[1], temp: Math.round(c.temperature_2m), cond: cond[0], hum: c.relative_humidity_2m, wind: Math.round(c.wind_speed_10m), days: days },
          actions: [link("trip")]
        };
      });
    }).catch(function () {
      return { text: "I couldn't reach the weather service just now. 🌧️ Please check your connection, or try the weather box on **GO Trip**.", actions: [link("trip")] };
    });
  }

  function liveProducts(term) {
    return getJSON("https://dummyjson.com/products/search?limit=4&q=" + encodeURIComponent(term)).then(function (d) {
      if (!d.products || !d.products.length) return { text: "I couldn't find products matching **" + esc(term) + "**. Try a simpler word like *phone*, *laptop*, *perfume* or *watch*.", actions: [link("shop")] };
      return {
        text: "Here are some **" + esc(term) + "** from GO Shop (sample catalogue, prices in USD):",
        cards: d.products.map(function (p) {
          return { img: p.thumbnail, title: p.title, meta: "$" + Number(p.price).toFixed(2) + " · ★ " + p.rating, sub: p.category, href: BASE + "shop.html" };
        }),
        actions: [link("shop")]
      };
    }).catch(function () {
      return { text: "I couldn't load the catalogue right now. 🛍️ You can browse everything directly on **GO Shop**.", actions: [link("shop")] };
    });
  }

  function liveRecipes(term) {
    return getJSON("https://dummyjson.com/recipes/search?limit=4&q=" + encodeURIComponent(term)).then(function (d) {
      if (!d.recipes || !d.recipes.length) return { text: "I couldn't find a dish matching **" + esc(term) + "**. Try *pizza*, *pasta*, *biryani* or *salad*.", actions: [link("eat")] };
      return {
        text: "Here are some **" + esc(term) + "** ideas from GO Eat:",
        cards: d.recipes.map(function (r) {
          return { img: r.image, title: r.name, meta: r.cuisine + " · " + (r.prepTimeMinutes + r.cookTimeMinutes) + " min · ★ " + r.rating, sub: r.difficulty, href: BASE + "eat.html" };
        }),
        actions: [link("eat")]
      };
    }).catch(function () {
      return { text: "I couldn't load the menu right now. 🍽️ You can explore it directly on **GO Eat**.", actions: [link("eat")] };
    });
  }

  /* --------------------------- intent routing --------------------------- */
  var STOP = "a an the some any me my for of in on at to is are am be i you we it this that please can could would should do does did want need looking look find show search get give tell about and or with from near good best cheap top nice available there have has i'd i'm im ll recommend suggest buy purchase order browse see".split(" ");
  function extractTerm(text) {
    var words = norm(text).trim().split(" ").filter(function (w) { return w && STOP.indexOf(w) === -1 && !/^[\d.₹$]+$/.test(w); });
    return words.join(" ").replace(/\b(recipes?|dish(es)?|food|products?|items?|gopilot|dogo|shop|eat|menu|catalogue|catalog)\b/g, "").replace(/\s+/g, " ").trim();
  }

  function parseNumber(text) {
    var m = String(text).replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : null;
  }

  function respond(text) {
    var t = norm(text), service = detectService(text), topic = detectTopic(text);
    var n, m;

    /* 1) calculators */
    var km = String(text).replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(km|kms|kilomet(?:er|re)s?|k\.m)/i);
    if (km) {
      var dist = parseFloat(km[1]);
      var v = RIDES.filter(function (r) { return t.indexOf(" " + r.n.toLowerCase().replace("go ", "") + " ") > -1 || t.indexOf(r.n.toLowerCase()) > -1; });
      var list = v.length ? v : RIDES;
      var lines = list.map(function (r) { return "- **" + r.n + "** (" + r.seats + " seat" + (r.seats > 1 ? "s" : "") + ") — **" + rupees(rideFare(dist, r.rate)) + "**"; }).join("\n");
      return { text: "Estimated demo fare for **" + dist + " km**:\n\n" + lines + "\n\n*Formula: ₹50 + distance × rate (minimum ₹50). Not a commercial quote.*", actions: [link("ride")] };
    }
    var amt = /(₹|rs\.?\s*\d|rupees?|inr)/i.test(text) || (service === "eat" && /\d/.test(text));
    if ((topic === "price" || /bill|total|grand/.test(t)) && amt && service !== "shop" && service !== "ride" && parseNumber(text)) {
      var s = parseNumber(text), tax = Math.round(s * 0.05), tot = s + 30 + 5 + tax;
      return { text: "Your estimated **GO Eat** bill:\n\n- Food total — " + rupees(s) + "\n- Delivery fee — ₹30\n- Platform fee — ₹5\n- Estimated tax (5%) — " + rupees(tax) + "\n\n**Grand total: " + rupees(tot) + "**\n\n*Sample estimate for the demo.*", actions: [link("eat")] };
    }
    if (/\$\s*\d|\d\s*(usd|dollars?)/i.test(text) && (service === "shop" || topic === "price" || /cart|total/.test(t))) {
      var sub = parseNumber(text), tt = sub + 4.99 + 1;
      return { text: "Your estimated **GO Shop** total:\n\n- Subtotal — $" + sub.toFixed(2) + "\n- Shipping — $4.99\n- Platform fee — $1.00\n\n**Total: $" + tt.toFixed(2) + "**", actions: [link("shop")] };
    }

    /* 2) weather */
    if (/weather|temperature|forecast|rain|how hot|how cold/.test(t)) {
      m = String(text).match(/(?:in|at|for|of)\s+([a-zA-Z][a-zA-Z .'-]{1,40}?)\s*(?:today|tomorrow|now|right now|this week|\?|$)/i);
      var place = m ? m[1].trim() : "";
      if (!place) {
        var rest = extractTerm(text).replace(/\b(weather|temperature|forecast|rain|hot|cold|how|what|whats|today|tomorrow|now|like)\b/g, "").trim();
        place = rest;
      }
      if (place) return liveWeather(place);
      return { text: "Which city's weather would you like? For example: *\"weather in Goa\"*.", chips: ["Weather in Goa", "Weather in Delhi", "Weather in Manali"] };
    }

    /* 3) live product / recipe search */
    var wantsSearch = /\b(find|show|search|looking for|look for|recommend|suggest|any|do you have|got|want|need|buy)\b/.test(t);
    var wantsRecipe = /\b(recipe|recipes|dish|dishes|cook|cooking|biryani|pizza|pasta|curry|salad|noodles|burger|cake|dessert|soup|sandwich|paneer|chicken|rice)\b/.test(t);
    if (wantsRecipe && (wantsSearch || /recipe|dish/.test(t)) && !/how (do|to|can).*order/.test(t)) {
      var rt = extractTerm(text);
      if (rt) return liveRecipes(rt);
    }
    if (wantsSearch && (service === "shop" || (!service && !topic) || /\b(laptop|phone|mobile|watch|perfume|shirt|shoes?|bag|headphones?|earphones?|camera|sunglasses|furniture|lipstick|skincare|grocer(y|ies)|fragrance|tablet|dress|jewel(l)?ery|lamp|mascara)\b/.test(t))) {
      var pt = extractTerm(text);
      if (pt && pt.split(" ").length <= 4) return liveProducts(pt);
    }

    /* 4) trip checklist special */
    if (service === "trip" && /checklist|packing|pack|carry|essentials/.test(t)) return SVC.trip.checklist;

    /* 5) general intents */
    var best = null, bestScore = 0;
    GENERAL.forEach(function (g) {
      var sc = score(text, g[1]);
      if (g[0] === "greet" || g[0] === "thanks" || g[0] === "bye") { if (t.trim().split(" ").length > 4) sc = 0; }
      if (sc >= 2 || (sc >= g[2] && sc > 0 && g[0] === "greet")) { sc += g[2] * 0.1; if (sc > bestScore) { best = g[0]; bestScore = sc; } }
    });
    /* a service plus a topic is more specific than a generic intent */
    var specificService = service && (topic === "price" || topic === "how" || topic === "info" || /\b(go )?(ride|eat|shop|trip)\b/.test(t));
    /* on a service page, "how are fees calculated?" means *this* service */
    if (!service && SVC[PAGE_KEY] && (best === "pricing" || best === "siteguide") && topic) best = null;
    if (best && !(specificService && ["pricing", "services", "siteguide", "demo", "help", "who", "payment", "tracking", "offers", "privacy"].indexOf(best) > -1 && bestScore < 5)) {
      return KB[best]();
    }

    /* 6) service × topic */
    if (service && SVC[service]) {
      var tp = topic || "info";
      if (!SVC[service][tp]) tp = "info";
      return SVC[service][tp];
    }

    /* 7) page-aware generic questions */
    if (topic && PAGES[PAGE_KEY] && SVC[PAGE_KEY]) {
      return SVC[PAGE_KEY][SVC[PAGE_KEY][topic] ? topic : "info"];
    }
    if (topic === "price") return KB.pricing();
    if (topic === "how") return KB.siteguide();

    return {
      text: "I'm not fully sure about that one, but I'd love to help! 🙂 I can answer questions about **GO Ride, GO Eat, GO Shop, GO Trip**, pricing, accounts, payments and how to use the site.\n\nYou can also ask me to *find a product*, *find a recipe* or *check the weather*.",
      chips: ["What can DO&GO do?", "Show me pricing", "How do I use this site?"]
    };
  }

  /* ----------------------------- UI (Shadow DOM) ------------------------ */
  var CSS = "\
:host{all:initial}\
*{box-sizing:border-box;margin:0;padding:0;font-family:'DM Sans','Segoe UI',Arial,sans-serif}\
:host{--green:#123b2d;--dark:#09271d;--mid:#1e5741;--gold:#c6a66a;--gold-l:#e7d2a5;--gold-d:#987744;--paper:#f7f5ef;--ink:#14251e;--muted:#6f776f;--line:#e5e0d4}\
button{cursor:pointer;border:0;background:none;color:inherit;font:inherit}\
.launcher{position:fixed;right:22px;bottom:22px;z-index:9990;width:68px;height:68px;border-radius:50%;padding:0;background:var(--dark);box-shadow:0 10px 30px rgba(9,39,29,.45),0 0 0 2px rgba(198,166,106,.55);transition:transform .25s ease,box-shadow .25s ease}\
.launcher:hover{transform:translateY(-3px) scale(1.05);box-shadow:0 16px 38px rgba(9,39,29,.5),0 0 0 3px var(--gold)}\
.launcher img{width:100%;height:100%;display:block;border-radius:50%}\
.launcher:before{content:'';position:absolute;inset:-6px;border-radius:50%;border:2px solid var(--gold);opacity:0;animation:pulse 2.8s ease-out infinite}\
@keyframes pulse{0%{transform:scale(.88);opacity:.7}100%{transform:scale(1.35);opacity:0}}\
.launcher.hidden{transform:scale(0);opacity:0;pointer-events:none}\
.teaser{position:fixed;right:102px;bottom:36px;z-index:9990;max-width:230px;background:#fff;color:var(--ink);border:1px solid var(--line);border-radius:16px 16px 4px 16px;padding:11px 15px;font-size:13.5px;line-height:1.45;box-shadow:0 12px 30px rgba(9,39,29,.18);opacity:0;transform:translateY(8px);pointer-events:none;transition:.35s ease}\
.teaser.show{opacity:1;transform:none;pointer-events:auto;cursor:pointer}\
.teaser b{color:var(--green)}\
.panel{position:fixed;right:22px;bottom:22px;z-index:9991;width:410px;max-width:calc(100vw - 24px);height:min(680px,calc(100vh - 44px));display:flex;flex-direction:column;background:var(--paper);border-radius:24px;overflow:hidden;box-shadow:0 30px 80px rgba(6,27,20,.38),0 0 0 1px rgba(198,166,106,.4);transform-origin:bottom right;transform:scale(.85) translateY(20px);opacity:0;visibility:hidden;transition:transform .3s cubic-bezier(.2,.9,.3,1.1),opacity .25s ease,visibility .25s}\
.panel.open{transform:none;opacity:1;visibility:visible}\
.head{display:flex;align-items:center;gap:12px;padding:14px 16px;background:linear-gradient(120deg,#09271d,#123b2d 60%,#1e5741);color:#fff;border-bottom:2px solid var(--gold-d)}\
.head img{width:42px;height:42px;border-radius:50%;box-shadow:0 0 0 2px rgba(231,210,165,.55)}\
.head .t{flex:1;min-width:0}\
.head strong{display:block;font-family:'Playfair Display',Georgia,serif;font-size:19px;letter-spacing:1.5px;color:var(--gold-l);font-weight:600}\
.head small{display:flex;align-items:center;gap:6px;font-size:11.5px;color:#cfd9d2}\
.head small i{width:7px;height:7px;border-radius:50%;background:#5fe39a;box-shadow:0 0 8px #5fe39a}\
.ib{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:#e8ddc5;transition:background .2s}\
.ib:hover,.ib:focus-visible{background:rgba(255,255,255,.14);outline:none}\
.ib svg{width:18px;height:18px}\
.body{flex:1;overflow-y:auto;padding:18px 16px 8px;scroll-behavior:smooth;background:radial-gradient(circle at 100% 0,rgba(198,166,106,.12),transparent 40%),var(--paper)}\
.body::-webkit-scrollbar{width:6px}.body::-webkit-scrollbar-thumb{background:#d8cfb8;border-radius:6px}\
.welcome{text-align:center;padding:8px 6px 4px;animation:rise .6s ease both}\
.welcome img{width:84px;height:84px;filter:drop-shadow(0 10px 18px rgba(9,39,29,.3));animation:float 4s ease-in-out infinite}\
@keyframes float{50%{transform:translateY(-6px)}}\
.welcome h2{margin-top:12px;font-family:'Playfair Display',Georgia,serif;font-size:27px;line-height:1.2;font-weight:600;background:linear-gradient(100deg,#1e5741,#987744 55%,#c6a66a);-webkit-background-clip:text;background-clip:text;color:transparent}\
.welcome p{margin-top:6px;color:var(--muted);font-size:14.5px}\
@keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}\
.row{display:flex;gap:9px;margin:14px 0;animation:rise .35s ease both}\
.row.user{justify-content:flex-end}\
.av{width:30px;height:30px;border-radius:50%;flex:none;margin-top:2px}\
.col{max-width:calc(100% - 42px);min-width:0}\
.bubble{padding:11px 14px;border-radius:18px;font-size:14.5px;line-height:1.55;color:var(--ink);word-wrap:break-word;overflow-wrap:anywhere}\
.bot .bubble{background:#fff;border:1px solid var(--line);border-top-left-radius:5px;box-shadow:0 4px 14px rgba(12,36,26,.05)}\
.user .bubble{background:linear-gradient(130deg,#1e5741,#123b2d);color:#f7f1e0;border-bottom-right-radius:5px;max-width:86%}\
.bubble ul{margin:6px 0 2px 0;padding-left:18px}.bubble li{margin:3px 0}\
.bubble p+p,.bubble ul+p,.bubble p+ul{margin-top:8px}\
.bubble strong{color:var(--green)}.user .bubble strong{color:var(--gold-l)}\
.bubble em{color:#5d655e}\
.bubble a{color:var(--gold-d);font-weight:700}\
.cursor:after{content:'';display:inline-block;width:7px;height:15px;margin-left:2px;vertical-align:-2px;background:var(--gold);border-radius:2px;animation:blink .8s steps(2) infinite}\
@keyframes blink{50%{opacity:0}}\
.typing{display:flex;gap:5px;padding:14px 16px}\
.typing i{width:8px;height:8px;border-radius:50%;background:linear-gradient(135deg,var(--gold),var(--mid));animation:bounce 1.1s ease-in-out infinite}\
.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}\
@keyframes bounce{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-6px);opacity:1}}\
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}\
.chip{padding:8px 13px;border-radius:999px;font-size:13px;color:var(--green);background:#fff;border:1px solid rgba(152,119,68,.5);transition:all .2s;text-align:left}\
.chip:hover,.chip:focus-visible{background:var(--green);color:var(--gold-l);border-color:var(--green);transform:translateY(-1px);outline:none}\
.welcome .chips{justify-content:center;margin-top:18px}\
.act{display:inline-flex;align-items:center;padding:8px 14px;border-radius:999px;font-size:13px;font-weight:700;text-decoration:none;color:#10281e;background:linear-gradient(120deg,#ead9ad,#c6a66a,#a7834d);transition:transform .2s,filter .2s}\
.act:hover{transform:translateY(-2px);filter:brightness(1.06)}\
.cards{display:grid;gap:8px;margin-top:10px}\
.card{display:flex;gap:11px;align-items:center;text-decoration:none;color:inherit;background:#fff;border:1px solid var(--line);border-radius:14px;padding:8px;transition:all .25s}\
.card:hover{border-color:var(--gold);transform:translateY(-2px);box-shadow:0 10px 22px rgba(12,36,26,.1)}\
.card img{width:58px;height:58px;border-radius:10px;object-fit:cover;background:var(--ivory,#eee9dc);flex:none}\
.card b{display:block;font-size:13.5px;color:var(--green);line-height:1.3}\
.card span{display:block;font-size:12.5px;color:var(--muted);margin-top:2px}\
.card em{font-style:normal;font-size:11.5px;color:var(--gold-d);text-transform:capitalize}\
.wx{margin-top:10px;border-radius:16px;overflow:hidden;background:linear-gradient(135deg,#123b2d,#1e5741);color:#f7f1e0}\
.wx .now{display:flex;align-items:center;gap:12px;padding:14px 16px}\
.wx .big{font-size:42px;line-height:1}\
.wx .tmp{font-size:32px;font-weight:700;color:var(--gold-l);line-height:1}\
.wx .cnd{font-size:13px;opacity:.9;margin-top:3px}\
.wx .mt{font-size:12px;opacity:.75;margin-top:2px}\
.wx .days{display:grid;grid-template-columns:repeat(3,1fr);background:rgba(0,0,0,.18);text-align:center;padding:9px 4px;font-size:12px}\
.wx .days b{display:block;color:var(--gold-l)}\
.foot{padding:10px 14px 12px;background:#fff;border-top:1px solid var(--line)}\
.box{display:flex;align-items:flex-end;gap:8px;background:var(--paper);border:1.5px solid #d9d2bd;border-radius:22px;padding:6px 6px 6px 16px;transition:border-color .2s,box-shadow .2s}\
.box:focus-within{border-color:var(--gold-d);box-shadow:0 0 0 3px rgba(198,166,106,.22)}\
textarea{flex:1;border:0;outline:0;background:transparent;resize:none;font-size:15px;line-height:1.4;padding:8px 0;max-height:110px;color:var(--ink)}\
textarea::placeholder{color:#9a9f97}\
.send{width:38px;height:38px;border-radius:50%;flex:none;display:grid;place-items:center;background:linear-gradient(130deg,#ead9ad,#c6a66a,#a7834d);color:#10281e;transition:transform .2s,opacity .2s}\
.send:hover:not(:disabled){transform:scale(1.08)}\
.send:disabled{opacity:.4;cursor:default}\
.send svg{width:18px;height:18px}\
.note{margin-top:7px;text-align:center;font-size:11px;color:var(--muted)}\
@media(max-width:520px){.panel{right:0;bottom:0;width:100vw;max-width:100vw;height:100dvh;height:100vh;border-radius:0}.launcher{right:16px;bottom:16px;width:60px;height:60px}.teaser{right:88px;bottom:26px}@supports(height:100dvh){.panel{height:100dvh}}}\
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition-duration:.01ms!important}}";

  var ICON = {
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>'
  };

  var host, root, panel, body, input, sendBtn, launcher, teaser;
  var history = [];
  var busy = false;

  function mdInline(s) {
    return s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  }
  function md(raw) {
    var lines = esc(raw).split("\n"), out = [], inList = false, para = [];
    function flush() { if (para.length) { out.push("<p>" + mdInline(para.join("<br>")) + "</p>"); para = []; } }
    lines.forEach(function (ln) {
      var li = ln.match(/^\s*[-•]\s+(.*)$/);
      if (li) { flush(); if (!inList) { out.push("<ul>"); inList = true; } out.push("<li>" + mdInline(li[1]) + "</li>"); }
      else {
        if (inList) { out.push("</ul>"); inList = false; }
        if (!ln.trim()) flush(); else para.push(ln);
      }
    });
    flush(); if (inList) out.push("</ul>");
    return out.join("");
  }

  function build() {
    host = document.createElement("div");
    host.id = "gopilot-root";
    root = host.attachShadow({ mode: "open" });
    root.innerHTML =
      "<style>" + CSS + "</style>" +
      '<div class="teaser" id="teaser" role="status"><b>Hi' + (firstName() ? " " + esc(firstName()) : "") + "!</b> I'm GoPilot ✦ Need help with rides, food, shopping or trips?</div>" +
      '<button class="launcher" id="launcher" aria-label="Open GoPilot AI assistant" title="Ask GoPilot"><img src="' + LOGO + '" alt="GoPilot"></button>' +
      '<section class="panel" id="panel" role="dialog" aria-label="GoPilot, the DO&amp;GO assistant" aria-modal="false">' +
      '<div class="head"><img src="' + LOGO + '" alt=""><div class="t"><strong>GoPilot</strong><small><i></i>DO&amp;GO AI guide · Online</small></div>' +
      '<button class="ib" id="reset" aria-label="Start a new chat" title="New chat">' + ICON.reset + "</button>" +
      '<button class="ib" id="close" aria-label="Close chat" title="Close">' + ICON.close + "</button></div>" +
      '<div class="body" id="body" aria-live="polite"></div>' +
      '<div class="foot"><div class="box"><textarea id="input" rows="1" maxlength="400" placeholder="Ask GoPilot anything about DO&amp;GO…" aria-label="Message GoPilot"></textarea>' +
      '<button class="send" id="send" aria-label="Send message" disabled>' + ICON.send + "</button></div>" +
      '<div class="note">GoPilot can make mistakes. All prices are demo estimates.</div></div></section>';
    document.body.appendChild(host);

    panel = $("#panel", root); body = $("#body", root); input = $("#input", root);
    sendBtn = $("#send", root); launcher = $("#launcher", root); teaser = $("#teaser", root);

    launcher.addEventListener("click", function () { openPanel(true); });
    teaser.addEventListener("click", function () { openPanel(true); });
    $("#close", root).addEventListener("click", function () { openPanel(false); });
    $("#reset", root).addEventListener("click", resetChat);
    sendBtn.addEventListener("click", submit);
    input.addEventListener("input", function () {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 110) + "px";
      sendBtn.disabled = !input.value.trim() || busy;
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel.classList.contains("open")) openPanel(false);
    });
    root.addEventListener("click", function (e) {
      var c = e.target.closest && e.target.closest("[data-q]");
      if (c) ask(c.getAttribute("data-q"));
    });
  }

  function openPanel(open) {
    panel.classList.toggle("open", open);
    launcher.classList.toggle("hidden", open);
    teaser.classList.remove("show");
    store("sessionStorage", "gopilot_open", open ? "1" : "0");
    store("sessionStorage", "gopilot_teased", "1");
    if (open) setTimeout(function () { input.focus({ preventScroll: true }); scrollDown(); }, 250);
    else launcher.focus({ preventScroll: true });
  }

  function scrollDown() { body.scrollTop = body.scrollHeight; }

  function chipsHTML(list) {
    return '<div class="chips">' + list.map(function (q) { return '<button class="chip" data-q="' + esc(q) + '">' + esc(q) + "</button>"; }).join("") + "</div>";
  }

  function renderWelcome() {
    var n = firstName();
    var list = CHIPS[PAGE_KEY] || CHIPS.home;
    body.innerHTML =
      '<div class="welcome"><img src="' + LOGO + '" alt="GoPilot logo"><h2>Hello' + (n ? ", " + esc(n) : "") + '</h2><p>How can I help you today?</p>' +
      chipsHTML(list) + "</div>";
  }

  function extrasHTML(m) {
    var h = "";
    if (m.weather) {
      var w = m.weather;
      h += '<div class="wx"><div class="now"><div class="big">' + w.icon + '</div><div><div class="tmp">' + w.temp + '°C</div><div class="cnd">' + esc(w.cond) + '</div><div class="mt">Humidity ' + w.hum + '% · Wind ' + w.wind + ' km/h</div></div></div><div class="days">' +
        w.days.map(function (d) { return "<div><b>" + esc(d.day) + "</b>" + d.icon + " " + d.hi + "° / " + d.lo + "°</div>"; }).join("") + "</div></div>";
    }
    if (m.cards) {
      h += '<div class="cards">' + m.cards.map(function (c) {
        return '<a class="card" href="' + esc(c.href) + '"><img src="' + esc(c.img) + '" alt="" loading="lazy"><div><b>' + esc(c.title) + "</b><span>" + esc(c.meta) + "</span><em>" + esc(c.sub || "") + "</em></div></a>";
      }).join("") + "</div>";
    }
    if (m.actions && m.actions.length) {
      h += '<div class="chips">' + m.actions.map(function (a) { return '<a class="act" href="' + esc(a.href) + '">' + esc(a.label) + "</a>"; }).join("") + "</div>";
    }
    if (m.chips && m.chips.length) h += chipsHTML(m.chips);
    return h;
  }

  function botRow(m) {
    return '<div class="row bot"><img class="av" src="' + LOGO + '" alt=""><div class="col"><div class="bubble">' + md(m.text) + "</div>" + extrasHTML(m) + "</div></div>";
  }
  function userRow(text) {
    return '<div class="row user"><div class="bubble">' + esc(text) + "</div></div>";
  }

  function persist() {
    store("sessionStorage", "gopilot_chat", JSON.stringify(history.slice(-30)));
  }

  function restore() {
    var saved = null;
    try { saved = JSON.parse(store("sessionStorage", "gopilot_chat") || "null"); } catch (e) { }
    if (saved && saved.length) {
      history = saved; body.innerHTML = "";
      history.forEach(function (m) { body.insertAdjacentHTML("beforeend", m.role === "user" ? userRow(m.text) : botRow(m)); });
      scrollDown();
    } else renderWelcome();
  }

  function resetChat() {
    history = []; persist(); renderWelcome(); input.focus();
  }

  function ask(text) {
    if (busy) return;
    input.value = ""; input.style.height = "auto"; sendBtn.disabled = true;
    handle(text);
  }
  function submit() {
    var v = input.value.trim();
    if (!v || busy) return;
    ask(v);
  }

  function handle(text) {
    var w = body.querySelector(".welcome"); if (w) body.innerHTML = "";
    body.insertAdjacentHTML("beforeend", userRow(text));
    history.push({ role: "user", text: text });
    busy = true;
    var typing = document.createElement("div");
    typing.className = "row bot";
    typing.innerHTML = '<img class="av" src="' + LOGO + '" alt=""><div class="col"><div class="bubble typing" aria-label="GoPilot is typing"><i></i><i></i><i></i></div></div>';
    body.appendChild(typing); scrollDown();

    var started = Date.now();
    var work;
    if (CFG.apiEndpoint) {
      work = fetch(CFG.apiEndpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: history.slice(-10), page: PAGE })
      }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) { if (!d || !d.reply) throw 0; return { text: String(d.reply) }; })
        .catch(function () { return Promise.resolve(respond(text)); });
    } else {
      work = Promise.resolve().then(function () { return respond(text); });
    }
    work.catch(function () {
      return { text: "Oops — something went wrong on my side. Please try again. 🙏" };
    }).then(function (m) {
      var wait = Math.max(0, 550 - (Date.now() - started));
      setTimeout(function () { typing.remove(); stream(m); }, wait);
    });
  }

  /* word-by-word reveal, like a modern AI chat */
  function stream(m) {
    var wrap = document.createElement("div");
    wrap.className = "row bot";
    wrap.innerHTML = '<img class="av" src="' + LOGO + '" alt=""><div class="col"><div class="bubble cursor"></div></div>';
    body.appendChild(wrap);
    var bubble = wrap.querySelector(".bubble"), col = wrap.querySelector(".col");
    var parts = m.text.split(/(\s+)/), i = 0;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function finish() {
      bubble.classList.remove("cursor");
      bubble.innerHTML = md(m.text);
      col.insertAdjacentHTML("beforeend", extrasHTML(m));
      history.push({ role: "bot", text: m.text, actions: m.actions, chips: m.chips, cards: m.cards, weather: m.weather });
      persist(); busy = false; sendBtn.disabled = !input.value.trim(); scrollDown();
    }
    if (reduce) return finish();
    (function tick() {
      i = Math.min(parts.length, i + 6);
      bubble.innerHTML = md(parts.slice(0, i).join(""));
      scrollDown();
      if (i < parts.length) setTimeout(tick, 22); else finish();
    })();
  }

  /* ------------------------------- boot -------------------------------- */
  function init() {
    build();
    restore();
    if (store("sessionStorage", "gopilot_open") === "1") {
      panel.classList.add("open"); launcher.classList.add("hidden");
      setTimeout(scrollDown, 50);
    } else if (!store("sessionStorage", "gopilot_teased")) {
      setTimeout(function () {
        if (!panel.classList.contains("open")) { teaser.classList.add("show"); store("sessionStorage", "gopilot_teased", "1"); }
      }, 4500);
      setTimeout(function () { teaser.classList.remove("show"); }, 12000);
    }
    window.GoPilot = {
      open: function () { openPanel(true); },
      close: function () { openPanel(false); },
      ask: function (q) { openPanel(true); ask(q); }
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
