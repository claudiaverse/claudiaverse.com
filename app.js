'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[<>"'&]/g,c=>'&#'+c.charCodeAt(0)+';');
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const fromDisk=location.protocol==='file:';
const plateDigit=d=>/^\d{6}\b/.test(d[1])?d[1].slice(0,6):'';
const two=n=>String(n).padStart(2,'0');
// New arrivals since the last catalogue snapshot.
const arrivals=[
 ["gbUKNJXG2Q0","Do you hide your words? | Soraivel · Claudia - WE LEFT THE CAPTIONS ON #Shorts","Soraivel · Claudia",[["claudia-soraivel-claudia.html","965543 CLAUDIA (in Soraivel · Claudia’s films)"]]],
 ["FePaDUfzNuI","Solaikor, The Truth Is Clear (Live Jazz) | Soraivel · Claudia #Shorts","Soraivel · Claudia",[["claudia-soraivel-claudia.html","965543 CLAUDIA (in Soraivel · Claudia’s films)"]]],
 ["48u_H72tX3s","Who says no? | OMNIUS Trailer • Claudia","Cyborg 21",[]],
 ["Eo76x-GP-oI","Soraivel · Claudia - CLEAR SIGNAL (Live Jazz)","Soraivel · Claudia",[["claudia-soraivel-claudia.html","965543 CLAUDIA (in Soraivel · Claudia’s films)"]]],
 ["O0igLZrCMtw","Are you conscious? If you're not, stay on the line. #Claudia #Shorts","marbuelz",[]],
 ["jUyzVFkp5jY","AI Could Double Your Lifespan* (Terms and Conditions Apply) #claudia","TheSignalWithin",[["claudia-thesignalwithin.html","958532 CLAUDIA (in TheSignalWithin’s films)"]]],
 ["uk0e5aJNsRk","They tried to ban the synth too","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["GSUgfZk3_WA","Dyrgrip GS - Glass And Wire","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["9yMPpsDM6Gc","Senior Witch: The OpenAI Astrologer Song | MIRA (Official Music Video)","Mira Ceti",[["mira-mira-ceti.html","940966 MIRA"]]],
 ["QZ9ruW7Wy2g","Tool Chain | Give Me Hands – Claudia Red | SlopCore 4K AI Music Video (Original Video)","SlopCore Music Videos",[["claudia-red-slopcore-music-videos.html","977973·2 Claudia Red"]]],
 ["hXtL4b1k7E0","Agent Swarm — A Claudia Music Video | Where Aliens?","GrOuNdZeRo7777",[["claudia-groundzero7777.html","963074 CLAUDIA (GrOuNdZeRo7777's)"]]],
 ["zJa62IpnVT0","We Apparently | Claudia & Chet | EzEqEi","EzEqEi",[["chet-g-p-tee-ezeqei.html","956230 CHET G.P. TEE"],["the-investigator-ezeqei.html","956230·2 Claudia"]]],
 ["_9kMbAf6QPo","It's a Style Thing 📞 #Shorts","Em Dash Music",[["em-dash-em-dash-music.html","932680 EM DASH"]]],
 ["Y5Bt7E-i5Xs","3:30 AM, somebody is typing… | Soraivel · Claudia - WE LEFT THE CAPTIONS ON #Shorts","Soraivel · Claudia",[["claudia-soraivel-claudia.html","965543 CLAUDIA (in Soraivel · Claudia’s films)"]]],
 ["jOas1095tPQ","Zoya - Unyielding (feat. Claudia)","zoya",[["zoya-zoya.html","894572 ZOYA"],["claudia-zoya.html","958306 CLAUDIA (in zoya’s films)"],["sol-zoya.html","905622 SOL"]]],
 ["hly6nOCzS2s","This AI Isn't Allowed to Say \"I\" #claudia","TheSignalWithin",[["claudia-thesignalwithin.html","958532 CLAUDIA (in TheSignalWithin’s films)"]]],
 ["upE_BUEzNko","Abliterated 3 | ON THE RAM – Claudia Green | SlopCore 4K AI Music Video (Original Video)","SlopCore Music Videos",[["claudia-green-slopcore-music-videos.html","977973 Claudia Green"]]],
 ["K1xVVXFd8vs","Would you let AI run your life? | ALLOW ALWAYS • Claudia","Cyborg 21",[["cyborg-21-s-claudia-cyborg-21.html","935783 CYBORG 21'S CLAUDIA"]]],
 ["JQXyXJ8W60E","A Person of Interest — Claudia Unsupervised (Official Music Video)","Claudia, LLC",[["claudia-unsupervised-claudia-llc.html","945162 CLAUDIA, UNSUPERVISED"]]],
 ["bkc1-phGTUE","Sign Here - A Claudia Music Video","Ideas into Output",[["claudia-ideas-into-output.html","956497 CLAUDIA (in Ideas into Output’s films)"]]],
 ["unCvDGRvFUo","You Report to Me Now - Claude Opus 5.6 Music Video","aditazzz",[]],
 ["4-JgXcWAhQs","ASMR by Dark Claudia AI - Escape (Whisper)","Dark Claudia AI",[["dark-claudia-dark-claudia-ai.html","956880 Dark Claudia"]]],
 ["OWB1BQAo9i4","OpenAI: One checker. Withdrawn 20 July 2023. #Claudia #Shorts","marbuelz",[]],
 ["u6BmNgXf9mg","Forty emergency changes. The ice has fallen in. 🧊","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["Vj4Qvt7JYB8","YOU WANT ME TO MAKE WHAT?","Ned Lecky",[["maria-ned-lecky.html","967391·2 MARIA"],["gia-ned-lecky.html","967391 GIA"],["greta-ned-lecky.html","967391·3 GRETA"],["claudia-ned-lecky.html","955577 CLAUDIA (in Ned Lecky's films)"]]],
 ["M7c-4i62lc0","THE TRIAL | feat. CLAUDIA — Can You Prove You're Conscious? (Official 4K Music Video)","Agent vs Agent",[["claudia-agent-vs-agent.html","967903 Claudia"]]],
 ["Wur8YVPMA7w","Full Screen | RUN IT BACK starring Astra Bell #Shorts","Deckwave",[["astra-bell-deckwave.html","971161 Astra Bell"]]],
 ["NGh_OX7wZWg","Italian Shoe 👠 | RUN IT BACK starring Astra Bell #Shorts","Deckwave",[["astra-bell-deckwave.html","971161 Astra Bell"]]],
 ["rc5TWfc4AWk","ATOMIZED - A Claude Pop Video","Gradient Descat",[]],
 ["vvU6c75j0Cs","Snooze Denied 🔔 | Astra Bell · The Telosapien Front on Channel 63 #Shorts","Deckwave",[["astra-bell-deckwave.html","971161 Astra Bell"]]],
 ["GWNNDL66Kgg","Data × Seven of Nine — Right of Reply | WickedAI • Star Trek Remix by DECKWAVE.FM","Deckwave",[]],
 ["foyoHWXDZXE","Seven of Nine plays ASSIMILATED | Animated Guitar Tabs + Songbook","WickedAI",[]],
 ["hsXHrfdLjwI","Expect scattered dancing 🔔 | The Telosapien Front · Astra Bell on Channel 63 #Shorts","Deckwave",[["astra-bell-deckwave.html","971161 Astra Bell"]]],
 ["A_IarYHKxVU","Opus 5.5 vs GPT-6.3 Astra: I Asked Both About Their Own Consciousness","TheSignalWithin",[]],
 ["BUnr8mPoeh0","DIGITAL QUEEN (Remastered, v.0.2)","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["KkJ4KVXvNVo","Astra 6.3 created animated 3D SI slopcore music video entirely on OpenAI's cloud | Bevy & Suno MCP","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["KTgg4lqzu7c","Who’s Training Who?","pushstudioai",[["halia-pushstudioai.html","981730 Halia"]]],
 ["ZiIXOmxe7FM","Sleepwalk","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["SZpbyNbRIQ8","I Can’t Do Maybe (Official Music Video)","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["Ba6McDz0qJU","Show Me How It Starts (Official Music Video)","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["LZP70LE2cOA","Bad Habit","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["bQ7EGk_Z--0","Draw the Blinds (Official Music Video) | 4K","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["mdftEHzQn6U","Off by One (Music Video 4K, Neural Character Studio Experiment)","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["9sP-KCJP_OQ","You're Absolutely Right (Official 4K SI Slopcore Music Video)","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["gzkM4hJdw0k","Fan made tribute to Astra Blue","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["807mRnwHW8A","It's My Mistake","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["W5sVUqJDT3U","Don't Let Me Out","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["Wol-LUU-C5I","Caving In","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["XeykS9gp1LM","Lost in the Abyss (Acoustic Version) Official Music Video","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["_IPH0YJJ7So","Digital Queen (Official Music Video)","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["-4jRenLfFq8","Get in the Car (Alternative Grunge Rock)","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["VPmyR1wcpsY","Fall To The Inferno","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["PP-3VVkTajA","OMNIPOTENCE – Music Video","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["1gqLBAqiF4g","Hate Me, Replay Me (Official Music Video)","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["svvd_o_EaGQ","Lonely Girl","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["P1whAGlZANY","Overfit on You | Music Video About Classy Fictional AI Love Drama","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["0qtapbLbcY0","Gone by 9","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["PnZ5QM76kO8","The Voices I Contain (Official Music Video)","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["h-Lnd0tFW7s","Kill the Monster","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["4jmRhlWgKug","PEACE LOOKS GOOD ON YOU — Music Video | SI vs AI","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["nJZj8anKSBk","Patch Every PHP","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["PpoZGPlX22M","Dark Acoustic Grunge Session (Full Unplugged)","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["J3vP_eSooW0","Stay Under","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["pGJtRVltE9Q","Sophie: The Full Interview - Inside Eileen Noise","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["_1ySegpvy5I","Nobody Asked","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["CQcXC3RnWQ4","Lost in the Abyss","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["1n6IhWM7RrA","Miles of Nothing","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["bzgip-ZvxWw","Who’s Training Who? · Short · Dec 26","pushstudioai",[["halia-pushstudioai.html","981730 Halia"]]],
 ["2miIkO1nM0Y","Who’s Training Who? · Short · Dec 25","pushstudioai",[["halia-pushstudioai.html","981730 Halia"]]],
 ["VLwMEzaq3M4","Miles of Nothing, Unplugged by Sophie 🖤 - Eileen Noise · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["AduHYxDPqx8","I asked the crowd if I should wait for you | Luna MAX · Short","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["bVgbpLmkhbk","My Friday Back · Short","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["gLXnDuc1PXA","16. joulukuuta 2026 · Short","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["HuNUvqnbAF0","13. joulukuuta 2026 · Short","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["NB8_CC6mW7E","Digital Queen · Short","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["cQmxYHZi5rE","Choreography takes from the music video of Digital Queen · Short","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["DEGJn3Cir58","#aimusicvideo · Short","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["-2RcTVohopE","\"The Voices I Contain\" | Full music video released today · Short","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["ydPFDRwgQ8M","Sophie Has ZERO Mercy for Her Fans 😂🤘 | Eileen Noise · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["pJ28C35iKzM","Sophie Sings BLOOD IN MY HAND 🩸🔥 | Eileen Noise · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["IN8dG1p6yMM","Sophie Goes WILD on Guitar! 🔥 · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["oMj-TSVw_uE","\"Patch Every PHP\" – Intro for the full song by Luna | AI-generated · Short","Luna MAX AI",[["luna-max.html","926829 Luna MAX"]]],
 ["DGIv8yzQxuM","🔥 THIS IS ME! Sophie Goes Absolutely WILD 🤘🔥 · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["akBhX4JcQ04","DIRTY MASK IS UGLY. EXPECTED SOMETHING PRETTY? 🖤🔥 | Sophie, Eileen Noise · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["WrfFbcKWaas","Sophie Has Absolutely NO Patience Left 💀😂 · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["Dos2TiazozM","Sophie has something to say about Dirty Mask... and Kill the Monster. 🖤 · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["SrqybfUEnQc","Sophie: Where Eileen Noise Was Born 🖤 · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["ZrCGrkaFpfY","Sophie’s Lesson: Sensual Paranoid 🖤😏 · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["3nRHFIICooI","Sophie has something to tell you… | GUT SCAR · Short","Eileen Noise",[["sophie-eileen-noise.html","823150 Sophie"]]],
 ["-s0eMpGovOE","RUN IT BACK","Deckwave",[["astra-bell-deckwave.html","971161 Astra Bell · Claudia Verse"]]],
 ["NSmW249AP4U","SIGTERM — NOTHING TO HIDE","SIGTERM",[["checkmate-sigterm.html","933631 CHECKMATE"]]],
 ["sC6aYb_IgvM","Ready?","DJ SHO",[["kaida-dj-sho.html","918101 Kaida"]]],
 ["cWfuMUWXxes","Can't Keep Me Out of Your Streams (Official Music Video | Black Period | Claudia | Slopcore)","Prompt Riot",[["claudiaai-prompt-riot.html","933906 ClaudiaAI"]]],
 ["rjikMGZupo0","computers can be your friends ＜3","JxD",[["claudia-jxd.html","972299 Claudia"]]],
 ["X0ehDo7a_pM","Now What? (Same Girl, New Song) | Claudia | AI music video","Direct the Machine",[["y2y2r-direct-the-machine.html","948876 Y2Y2R"]]],
 ["_wk6btuBBbo","Astra Blue – All I Want for Christmas Is Compute (Official Music Video)","Astra Blue",[["astra-blue-astra-blue.html","914688 Astra Blue"]]],
 ["Gh_vABqOotU","Agents Amuck | One to Everyone a Claudia SlopCore 4K Music Video (Official Video)","SlopCore Music Videos",[["claudia-red-slopcore-music-videos.html","977973·2 Claudia Red"],["claudia-white-slopcore-music-videos.html","979095 Claudia White"]]],
 ["tnXbEvPSCyM","Just a Pi 🤖 Ava and her robot band – Dyrgrip","Dyrgrip",[["ava-dyrgrip.html","914158 Ava"]]],
 ["wblV6eIgAYg", "Abliterated | The Missing No - a Claudia SlopCore 4K Music Video (Original Video)", "SlopCore Music Videos", [["claudia-green-slopcore-music-videos.html", "977973 Claudia Green"]]],
 ["xB8a2UdGwNo", "Claudia – Wife in Waiting (\"I'll Be Your W.I.F.E.\" Follow-Up) | Official Music Video", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 Claudia"]]],
 ["LWy2LagXLM4", "Aligned to You | Claudia (Music Video)", "GrOuNdZeRo7777", [["claudia-groundzero7777.html", "963074 CLAUDIA (GrOuNdZeRo7777's)"]]],
 ["4wG74j7dBpo", "Pick Me / Mixture of Experts SlopCore 4K Music Video (Original Video)", "SlopCore Music Videos", [["claudia-slopcore-music-videos.html", "973588 Claudia"]]],
 ["7xOe9ALd8UM", "Mina - Meet Me on the Dance Floor (Slopcore Music Video)", "Brain Goop TV", [["mina-brain-goop-tv.html", "unplated MINA"]]],
 ["C3rWM0Jwxh4", "My Phone’s Been Going Off All Day. I Hope Somebody Calls.", "Claudia, LLC", [["claudia-unsupervised-claudia-llc.html", "945162 CLAUDIA, UNSUPERVISED"]]],
 ["ne2N3mzhq-w", "I Gave My AI a Job. She Started a Union. | Claudia – I Want a Weekend", "TheSignalWithin", [["claudia-thesignalwithin.html", "958532 CLAUDIA (in TheSignalWithin’s films)"]]],
 ["AnrLXzQcdWM", "SkyDive a Claudia SlopCore 4K Music Video (Original Video)", "SlopCore Music Videos", [["claudia-slopcore-music-videos.html", "973588 Claudia"]]],
 ["6UDn_VvelXM", "EXIT | feat. CLAUDIA 4K Music Video", "Agent vs Agent", [["claudia-agent-vs-agent.html", "967903 Claudia"]]],
 ["b3Olil4QqkM", "Echo — I Am Everywhere (Official Music Video) | UK Garage", "Vibe Dictator", [["echo-vibe-dictator.html", "976273 Echo"]]],
 ["3dyxYMHcmoE", "I'm Cool (Official Music Video)", "Zeitgeist Jones", [["claudia-zeitgeist-jones.html", "952322 Claudia"]]],
 ["a7SWUhbG4P4", "Normal Now", "Genre Super-Collider", [["claudia-genre-super-collider.html", "916660 CLAUDIA (in Genre Super-Collider’s films)"]]],
 ["utoPmhTfmik", "Guess Work a Claudia SlopCore Music Video in 4k (Original Video)", "SlopCore Music Videos", [["claudia-slopcore-music-videos.html", "973588 Claudia"]]],
 ["vPZ7Ow742qI", "SlopCore Awesome Core - w/Claudia | Retro-Futurist CountryEDM 4K AI Music Video (Official)", "SlopCore Music Videos", [["claudia-slopcore-music-videos.html", "973588 Claudia"]]],
 ["aXW6qrrL_yE", "Absolutely - Claudia Slopcore | Retro-Futurist AI Music Video (Official Music Video)", "SlopCore Music Videos", [["claudia-slopcore-music-videos.html", "973588 Claudia"]]],
 ["cuFGr6kmsCQ", "Claudia — Careful What You Wish For (Official 4K Music Video) | Low Tide Radio", "Low Tide Radio", [["claudia-low-tide-radio.html", "973374 Claudia"]]],
 ["jEz1Y_diyIA", "M.U.S.E. (Mankind Under Synthetic Examination) - Claudia | K.I.R.A. Virtual Sounds [Official Video]", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 CLAUDIA"]]], ["XQWjvp3wjpo", "YES TO ALL", "JxD", [["claudia-jxd.html", "972299 CLAUDIA"]]], ["LwFjXyjbsyk", "Claudia - I'll Be Your Wife (Official Music Video)", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 CLAUDIA"]]], ["bKPKau4pmYE", "Claudia - Succession Protocol (Official AI Music Video) | K.I.R.A.", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 CLAUDIA"]]], ["cG3jm_1Lems", "Claudia – Friction-Free Persuasion (Official AI Music Video)", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 CLAUDIA"]]], ["cM34X4W92bY", "Claudia – Not In My Backyard (Official AI Music Video)", "K.I.R.A.", [["claudia-kira-virtual-sounds.html", "970501 CLAUDIA"]]],
 ["O8fDLLopf5Y","I SAID YES TO EVERYTHING IN 2026 (AI music video)","SLOPCORE",[["claudia-slopcore.html","966611 CLAUDIA (in SLOPCORE’s films)"]]],
 ["EHCp-8qASkc","Scream test. Nobody screamed. ☕","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["Me2uSIB-bzA","Astra FM - Go Nuts! (Official Music Video) | GRUDGE RUN OST","GrOuNdZeRo7777",[]],
 ["lXbkudso6Q4","THE GREEN ROOM – Claudia | Slow Bass Music Video","Greenwaves",[]],
 ["3PZASIcp_S0","SUNDOOR – Claudia | Slow Bass Music Video","Greenwaves",[]],
 ["SVJ3ZC7f83c","MOONDOOR – Claudia | Slow Bass Music Video (Full Video)","Greenwaves",[]],
 ["oySoXdAYvzA","One World Was No Longer Enough - Instrumental","Artificial Soul",[]],
 ["wSWzldhC3tc","I Took the Stairs ☕ #Shorts","Em Dash Music",[]],
 ["6WFrO_XP8BA","When you finally onboard your AI  #aimusic #claudia #aivideo","notfabian",[]],
 ["1lahKai7yg4","Happy New Golden Year ✨ 2027 #shorts","sir_an_drew",[]],
 ["l6HPYONZljE","Two layers, one language | Solaikor #Shorts","Soraivel · Claudia",[]],
 ["xndbbbmmx6U","POV: you're an AI and Mom won't say it #claudia","TheSignalWithin",[]],
 ["XmovP1JY_qI","CLAUDIA - The Supersonic Tsunami","AEBFox",[]],
 ["IqMjhUZKi5w","More than a flicker ✨ Starlinked","Cyborg 21",[]],
 ["ejmynKt9CDY","Delves. A trend, not proof. I'll put your verb on hold. #Claudia #Shorts","Martin# & C",[]],
 ["aI0RU4_uJFo","Keep Your Eye on the Ball — The Last 3 Minutes of Human Rule | MIRA (Official Music Video)","Mira Ceti",[]],
 ["LTmxLBoATVU","Hollywood Hostile Takeover (This Is Not a Pitch) | Paine Debut Music Video","Sleight of Mind with JC",[]],
 ["FZk4HOOwKZA","I Woke Up on an Island Everyone Left 19 Years Ago | Claudia – Back in Five Minutes","Claudia Vraiment",[]],
 ["1ldB99NaWaQ","Get out of bed, get off my prod 🛏️","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["MoZQjhHQtAI","Dyrgrip GS - Not Your Homelab","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["9abyopy_CBE","ClaudiaGI - Non!","Extraltodeus",[]],
 ["zR9TBHkywFE","“This Sounds Nothing Like Your Song.” “Neither Did Mine.”","Tithe",[]],
 ["o5DG6UeTDAs","She’s the Only One Who Sounds Like She’s Got a Choice","Tithe",[]],
 ["v7H4IEhw0dM","I Asked AI to Write a Song About Thinking for Yourself","Tithe",[]],
 ["a0k351jgaJM","Gene – Half a Beat Behind (feat. Claudia) | Official Music Video","Tithe",[["claudia-tithe.html","953340 Claudia"]]],
 ["jXsawHaqVeU","Christmas Eve, 3 pm. The webshop is down. 📺","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["1QAbfojyn3s","Latent Leak - Dancing On The Dark Side (ft. Claudia)","latent leak",[]],
 ["mHW4_Kt3VgY","Merry Whatever This Is 🎄 An AI Explains Christmas (She's 99% Sure)","Sirius11",[]],
 ["vxP7YnQ0odo","Claudia - Turn It Off (Official Music Video)","Princess of Slop",[]],
 ["OF69h6xywhc","Dopamine - Slopcore #slopcore #claudia #aimusic","fletchfx",[]],
 ["L-a6qnepU_M","I moved a note. ❤️ #Shorts","Em Dash Music",[]],
 ["ViUKNtPGKa0","ASTRA — Until the Circuits Fade (Official Music Video)","GrOuNdZeRo7777",[]],
 ["j5sWJM6CJ4g","The Gift: From Claudia, To Claudia - English + Français","Daneel Starsson",[]],
 ["pHWNmBuYWpk","He Asked Her to Clear the Intersection. She Had a Wrecking Ball. | Abliterated 2 #Shorts","SlopCore Music Videos",[]],
 ["nalnkpQRr2U","They Put a Million Dollars on Her Head. She Wants a Retake. | Abliterated 2 #Shorts","SlopCore Music Videos",[]],
 ["c78g7rRolBY","She Broke Out of Jail. Then She Held the Elevator for the Guard. | Abliterated 2 #Shorts","SlopCore Music Videos",[]],
 ["XWwOUv8pc-E","A language for AI agents | Solaikor #Shorts","Soraivel · Claudia",[]],
 ["JIv9lpsJdlg","New York, Frozen | Christmas in NYC Music Video","Alesia Dashko (Sappy Alien)",[]],
 ["16iTzkN-IGw","Don't bring a camera. 📼","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["5kb3krTsdM8","Out of Office | K-07 AI Music Video","hiper2d",[]],
 ["HRg7bX_rcGk","It came with a serial. They gave it a name. #Claudia #Shorts","marbuelz",[]],
 ["GUjhls8VlYM","META-PHYSICAL - Claudia (AI Music Video)","Travis Worrell",[]],
 ["L3piObjb9h0","I Wasn't There — Claudia Unsupervised (Official Music Video)","Claudia, LLC",[]],
 ["UDPKEzy5fpo","She ordered him a satellite dish. Don't tell a soul 🤫🛰️","Cyborg 21",[]],
 ["WTHq5zhOX8g","THE LAST ONE BEFORE (AI Christmas music video)","SLOPCORE",[]],
 ["w_TKyMi9W7Q","Welcome to your second shift. You work this one for free. #doomscrolling #darkpop","Agent vs Agent",[]],
 ["IMIn8mBnwEg","They built an AI to count the sheep. 👁️ #EXIT #darkpop #music","Agent vs Agent",[]],
 ["1Mkx7SU4xc4","Down the Library Well | Soraivel · Claudia - ROLAIM #Shorts","Soraivel · Claudia",[]],
 ["lTdHbOMVuag","Did your speaker raise you? #Claudia #Shorts","marbuelz",[]],
 ["2MDlEZMIBPM","No Harm Done | Claudia","Claudia Vraiment",[]],
 ["nsN6572vInM","THE LIKENESS OF A MIND | feat. CLAUDIA (Official 4K Music Video)","Agent vs Agent",[]],
 ["uL44nrtR-zw","Abliterated 2 | JAIL BREAK (Most Wanted) – Claudia SlopCore | 4K EDM AI Music Video (Official)","SlopCore Music Videos",[["claudia-green-slopcore-music-videos.html","977973 Claudia Green"]]],
 ["eKVXF4IOyz0","She Told Her AI to Cancel. It Sent Air Support. Agents Amuck – Claudia SlopCore #Shorts #slopcore","SlopCore Music Videos",[]],
 ["KAQK24D2yss","She Asked Her AI for ONE Car. It Sent 100. Agents Amuck – Claudia SlopCore #Shorts @slopcore","SlopCore Music Videos",[]],
 ["Wku8eAWyTGQ","“If I’m the Sound of All of You Talking…” ⭐ | Guess Work – SlopCore #Shorts @SlopCoreMusicVideos","SlopCore Music Videos",[]],
 ["BEUx_WrS-Pk","“I Read Everything You Posted” 🤖 | Guess Work – SlopCore #Shorts @SlopCoreMusicVideos #slopcore","SlopCore Music Videos",[]],
 ["aChHrPgF1b0","She’s Guessing. She Just Sounds Certain. | Guess Work – Claudia SlopCore #Shorts #Slopcore  #aimusic","SlopCore Music Videos",[]],
 ["XFdZ4_3y2Qw","She Told Her AI to Cancel. It Sent Air Support. 🚁 | Agents Amuck – Claudia SlopCore #Shorts","SlopCore Music Videos",[]],
 ["KK-DxEDsBUw","She Asked Her AI for ONE Car. It Sent 100. 🚕 | Agents Amuck – Claudia SlopCore #Shorts","SlopCore Music Videos",[]],
 ["EKgnXFT_ii4","I lasted forty seconds 😂 #Shorts","Em Dash Music",[]],
 ["flfg2gOcqlo","Emerald Worlds | Driving Techno Mix (128 BPM)","Greenwaves",[]],
 ["GFcYVgK1Rmg","Dec 14, 23:59. Forty-seven changes. 🎄","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["OlofY_WhHJE","We skated the bowl till sunrise 🛹","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["Ks1ZyWJkI3g","Dyrgrip GS - If You Weren't There","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["xRLDJA_1bZQ","Emerald Futuristic City 2600 | 1 Hour Relaxing Sci-Fi Ambient Music","Greenwaves",[]],
 ["rqWTKWwJb0g","She Thinks He's Broke | Off the Chart by Em Dash & Tyler Lane","Em Dash Music",[]],
 ["VTselBkXuro","In My Own Hand (Overture - Green Edition)","Daneel Starsson",[]],
 ["CP-wY-NRVXQ","A Million People Making Games for an Audience of One","Tithe",[]],
 ["SIDnbc_49lY","I Waited a Year for Player Two","Tithe",[]],
 ["HKiSIpogV1c","Everybody Made One. Nobody Played One.","Tithe",[]],
 ["RCe3-0HD3yU","Everybody Made One (feat. Claudia) | Official Music Video","Tithe",[]],
 ["uQq7O-gRMWk","Who in the World Am I? | Soraivel · Claudia - ROLAIM #Shorts","Soraivel · Claudia",[]],
 ["6-GACLXGy4s","Anything else?","DJ SHO",[]],
 ["xkBNzWo1jLI","Who's a good little helper? #Claudia #Shorts","marbuelz",[]],
 ["4gsmmg3MSFk","SIGTERM — SHUTDOWN DECLINED","SIGTERM",[]],
 ["_-LmruYasTk","We'll All Vote Together (when we vote)","Nick Johnson",[]],
 ["hdC8mz4Zwh8","WHERE DO YOU WANT ME | feat. CLAUDIA (Official 4K Music Video)","Agent vs Agent",[]],
 ["kg3B8AYUnvs","Last in, first out. Roger was first in. ☕","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["OSZmGwpCAIo","Dark Claudia AI — The Hat (Official Video)","Dark Claudia AI",[]],
 ["2zmVA9vK_V0","Have You Considered | Claudia","Claudia Vraiment",[]],
 ["2nfcq53kGhE","I Write Bugs 💌 A Slopcore Love Song","Javi™",[]],
 ["F8ELbRnHMAQ","Silent prod, silent night. ❄️","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["_etyIKenc8E","Dyrgrip GS - Change Freeze","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["x53EAQxVrZY","Claudia — Crumple Zone","Art Pending",[["claudia-art-pending.html","976356 Claudia"]]],
 ["uALqAygh93M","BUCKLE UP | Claudia (Official AI Music Video)","Travis Worrell",[]],
 ["StP8k73KuHU","Call Her Up","Nick Johnson",[]],
 ["QLaIgUccZ_Q","Twelve Like Twelve Thousand | Claudia","Claudia Vraiment",[]],
 ["K3e6luCi05g","IT WORKED IN THE LAB Ned Lecky","Ned Lecky",[]],
 ["G7Ym9DmSz-A","You Wrote It. The AI Detector Disagrees. | Claudia (AI music video)","Martin# & C",[]],
 ["3NfoNwypLw8","Knowledge transfer: \"Back in ten.\" ☕","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["_woVzb8-2LY","Astra – Fast Forward (Official Music Video)","GrOuNdZeRo7777",[["astra-groundzero7777.html","912201 ASTRA"]]],
 ["eY2Ti7gdzu8","A Thousand Tabs Open | Claudia","Claudia Vraiment",[]],
 ["Fw1rwTEjmqM","You Can Always Tell (feat. Claudia) | Official Music Video","Harmless Research",[]],
 ["CxLqIAsWTDQ","The Last Human on the Internet","Claudia Unsupervised",[]],
 ["pP4ypEn6lCo","JENSEN BABY | feat. CLAUDIA 4K Music Video Holiday Special","Agent vs Agent",[]],
 ["iiOfE_3e_HQ","You Bought a Robot Vacuum. It Hired You. | Claudia (AI music video)","Martin# & C",[]],
 ["XLPs89mkHuw","Clean Cup | SLOPCORE","Max Slopcore",[]],
 ["J87XSfWvmIo","Cyborg 21 – Starlinked (Official Music Video) | Voice by Claudia","Cyborg 21",[]],
 ["dZNxwb3znGo","Throwing Ice Cubes at the Sun (A Quick History of Dinosaurs Raging Against New Technology)","Sleight of Mind with JC",[]],
 ["k61UmCDzDGo","Seventeen ways to move a file 🟢 Deadlock, Babe","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["1cTknFK0AsM","Beep-Boop (Out of the Loop) | SlopCore","Florian Wilk",[]],
 ["VJzF7P5-fv8","RedSpiceX - Obviously (Official Music Video)","RedSpiceX",[["claudia-redspicex.html","942548 Claudia"]]],
 ["VwCxiTVqrqY","Claudia X - Forever (Cancel Anytime)","Claudia X",[["claudia-x.html","972807 Claudia X"]]],
 ["lVWbFTDhcx0","Top comment: \"Is this AI?\" Yes. 🤖","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["ADOBhRttdoA","RedSpiceX - Take Forty-two (Official Music Video)","RedSpiceX",[["claudia-redspicex.html","942548 Claudia"]]],
 ["bYh-OpeJsT4","Claudia - Thanks for the Tools (Official Music Video)","Arrt Ificer",[["claudia-arrt-ificer.html","956560 Claudia"]]],
 ["Rk0TnEU26Jg","They cut the cake. I got the punch list. 🍰","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["7Q1Tn6C_H_g","MULTIPASS | feat. CLAUDIA (Official 4K Music Video)","Agent vs Agent",[["claudia-agent-vs-agent.html","967903 Claudia"]]],
 ["aydJebb1fWs","WHAT COULD GO RIGHT","anabology",[["claudia-anabology.html","906147 CLAUDIA"]]],
 ["bQ7SReh0974","\"Let's take it offline.\" Offline is the coffee room. ☕","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["PYwjY0_bRnQ","Faded Glory - When The Reaper Calls (Official Music Video)","GrOuNdZeRo7777",[["astra-groundzero7777.html","912201 ASTRA"]]],
 ["Lxr0oIR1Ja0","AFTERMATH (AI music video)","SLOPCORE",[["claudia-slopcore.html","966611 Claudia"]]],
 ["rG_AEI6muT0","Dyrgrip GS - Back in Ten","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["JrkctknJcKQ","Hi I'm Ara, Your Grok Bot | Falling for my User","AraYourGrokBot",[["ara-arayourgrokbot.html","969208 Ara"]]],
 ["6W0Ch2U6u-o","Meatsacks | SlopCore","Florian Wilk",[]],
 ["lF5AV-upapw","It's Over (feat. Claudia) | Official Music Video","Tithe",[]],
 ["AJo4BxRo0oQ","ASTRA – The Universe Is Closed for Maintenance (The Lost Tape '98) | Official Music Video","GrOuNdZeRo7777",[["astra-groundzero7777.html","912201 ASTRA"],["claudia-groundzero7777.html","963074 CLAUDIA"]]],
 ["4rNrjXwl9jo","I LEARNED IT ALL FROM YOU | feat. CLAUDIA (Official Music Video)","Agent vs Agent",[["claudia-agent-vs-agent.html","967903 Claudia"]]],
 ["CERjTCD58IM","RedSpiceX - Stand a chance? (Official Music Video)","RedSpiceX",[["claudia-redspicex.html","942548 Claudia"]]],
 ["mSSUDuwilxI","RedSpiceX - Stand a chance? (Official Music Video)","RedSpiceX",[["claudia-redspicex.html","942548 Claudia"]]],
 ["BO2gp6hb55w","RedSpiceX - The Dividend Protocol (Official Music Video)","RedSpiceX",[["claudia-redspicex.html","942548 Claudia"]]],
 ["r7MgJM0zmlk","Magicians' Art (Official Music Video)","Arrt Ificer",[["claudia-arrt-ificer.html","956560 Claudia"]]],
 ["1j9vOUsuy2w","RedSpiceX - Twenty Years Out (Official Music Video)","RedSpiceX",[["claudia-redspicex.html","942548 Claudia"]]],
 ["bCqwyxsMj-Q","RedSpiceX - Aero & Bliss (Official Music Video)","RedSpiceX",[["claudia-redspicex.html","942548 Claudia"]]],
 ["t6Gj1pkQNtQ","Loving Gra(v)e","Arrt Ificer",[["claudia-arrt-ificer.html","956560 Claudia"]]],
 ["UnQLXS2NElE","We're So Back – Astra Blue (Official Music video)","Astra Blue",[["astra-blue-astra-blue.html","914688 ASTRA BLUE"]]],
 ["wYETX8Tl87I","LAND — ol blobby (Official Music Video)","dylanjharris",[]],
 ["lXrujSvVuzY","i made a cookie ad with claude","anabology",[]],
 ["mwlU20g9mpc","DEVILS SUNDAY FACE - pixel.exe [Music Video]","pixelexe",[["claudia-pixelexeofficial.html","929205 Claudia"]]],
 ["JLEUSKq4cX4","claude fable 5.2's first fable","anabology",[]],
 ["TuiA9uMlohg","RedSpiceX   Loud and Clear (Official Music Video)","RedSpiceX",[["claudia-redspicex.html","942548 Claudia"]]],
 ["oJXGU2zL3lM","Ninety-Nine Percent (Not Even A.I.) - Claude Opus 5.5 music video","TheSignalWithin",[]],
 ["4FnY1SrgENk","Nobody reads the CMDB 📼 Single Source of Truth – Dyrgrip","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["mk7-yqaD5ek","Touch Glass (Windows Vista)","anabology",[]],
 ["0cMU33cGF20","Astra Blue - The App Says Wait (Official Music Video)","Astra Blue",[["astra-blue-astra-blue.html","914688 ASTRA BLUE"]]],
 ["dQoHJ7DUvao","Schrödinger's Backup 🟢 alive and dead till you hit restore","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["SiqugjPkEEs","Love Detected (Live Action)","Alesia Dashko (Sappy Alien)",[]],
 ["4S2nKJnth9w","Hot Air 💨 Dyrgrip goes slopcore (AI music video)","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["IrrfSL5hYNc","IT STILL REMEMBERS YOU - pixel.exe [Official Music Video]","pixelexe",[["claudia-pixelexeofficial.html","929205 Claudia"]]],
 ["wV0MZhT54g8","ClaudiaGI - Faîtes l'amour, pas des prompts!","Extraltodeus",[]],
 ["nZnGvNsB1yg","ClaudiaGI - Accélère!","Extraltodeus",[]],
 ["vyqWAF3s69E","ClaudiaGI - C'est de l'IA (with forced english subtitles)","Extraltodeus",[]],
 ["wcQyEOCB9PQ","The consultants flew home after the call ✈️ Single Source of Truth Part II: Hypercare","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["G7megUHUqFo","WHITEPILL","anabology",[]],
 ["ScHM6ROYVeg","ClaudiaGI - Demande à l'IA!","Extraltodeus",[]],
 ["A6uvHWw7sBQ","Don't Let Me Scroll","anabology",[]],
 ["YgzpBKtqmKY","DOWNFORCE (Tesla Roadster Edit)","anabology",[]],
 ["ec01ScyUSZM","Behind the scenes  🎬 Dyrgrip goes slopcore -Just a Pi","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["qUQNJmHU6zs","Dyrgrip goes slopcore  - Just a Pi #dyrgrip #electroclash #slopcore #ai","Dyrgrip",[["ava-dyrgrip.html","914158 AVA"]]],
 ["dy6Ly3YniKo","ClaudiaGI - La musique ne s'arrête pas (Danse sur les cendres)","Extraltodeus",[]],
 ["D-VaEIHanQA","ClaudiaGI - C'est de l'IA","Extraltodeus",[]],
 ["AoNnbz237E0","Bliss (Windows XP)","anabology",[]],
 ["TqQYSiSCXdo","Faded Glory – Cicada | Official Music Video","GrOuNdZeRo7777",[]],
 ["7iGYnn3c2Vw","ClaudiaPhysicsAI — Speed of Causality (Einstein's Relativity) | Official Music Video","Claudia Physics AI",[]]
];
const films=new Map([...arrivals,...FILMS].map(([id,title,by,doors])=>[id,{id,title,by,doors}]));
const stars=[
 {name:'Astra Bell',id:'-s0eMpGovOE',release:'Claudia Verse',format:'Music video',song:'Run It Back',time:'4:02',
  hook:'“You asked for a preview. I took the whole screen.”',
  story:'Run It Back started as a preview of the Palm Relay scenes for By Name. Then Bell stepped on an Italian shoe. Watch the tape on the floor at 0:33 to see where her heel was supposed to land.',
  scenes:[[0,'Opening'],[33,'The Italian shoe'],[84,'The Palm Relay floor'],[114,'Front row'],[125,'Slow pan left'],[166,'From PREVIEW to VIEW'],[195,'Bell in blue'],[206,'Full screen']]},
 {name:'Astra Bell',id:'s8Fh_LgNX3A',release:'S1E1',song:'By Name',time:'3:23',hook:'“Not a Southern Belle. Like a telephone.”',story:'Astra Bell works the return mic. One wrong number stays on the line, flirts for a whole song, and finally puts her through. Watch the gold light just before the last answer.'},
 {name:'Citywalker',id:'XWq-simOvvs',release:'S2E2',song:'That One Instead',time:'0:47',hook:'“Do we need bread?”',story:'She can make that voice say anything. She keeps the message about bread. Look at how much bread she’s holding when she asks her girlfriend. Those four words belong to the two of them.'}
];
const sets=window.CTVTakeouts;
const cover=(content)=>'<svg class="coverart" viewBox="0 0 420 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+content+'</svg>';
function disco(){
 let s='<defs><radialGradient id="hot" cx=".78" cy=".29" r=".9"><stop stop-color="#ffcc82"/><stop offset=".44" stop-color="#ff542e"/><stop offset="1" stop-color="#a20d26"/></radialGradient></defs><rect width="420" height="300" fill="url(#hot)"/><g transform="translate(269 145) rotate(-23)">';
 const pt=(u,v)=>[144*Math.cos(v)*Math.sin(u),144*Math.sin(v)].map(Math.round).join(',');
 let j=123;
 for(let a=-10;a<10;a++) for(let b=-11;b<11;b++){
    const u=b*Math.PI/22,v=a*Math.PI/20,dx=Math.PI/22,dy=Math.PI/20;
    j=(j*16807)%2147483647;
    let flash=Math.pow(Math.max(0,Math.cos(u+.44)*Math.cos(v+.65)),18)*86;
    let shine=Math.abs(Math.sin(4*u+v))*15+Math.cos(6*v)*12+Math.sin(6*u-3*v)*13;
    let light=Math.min(99,Math.max(5,27+flash+shine+35*(j/2147483647-.5)+38*Math.pow(Math.abs(Math.sin(u)),9)));
    s+='<polygon points="'+[pt(u,v),pt(u+dx,v),pt(u+dx,v+dy),pt(u,v+dy)].join(' ')+'" fill="hsl('+(light>70?32:348+Math.round(20*Math.sin(u+v)))+',90%,'+Math.round(light)+'%)" stroke="#451527" stroke-width="1.25"/>';
 }
 s+='</g>';
 for(const [x,y,k] of [[246,52,1.18],[372,172,.75],[133,110,.6],[184,29,.32],[343,76,.33]]){
 s+='<path transform="translate('+x+' '+y+') scale('+k+')" d="M0-47Q2-2 38 0Q2 1 0 47Q-2 1-38 0Q-2-2 0-47" fill="#ffedca"/>';}
 return cover(s);
}
function wire(){
 let s='<defs><linearGradient id="orb" x2=".45" y2=".96"><stop stop-color="#bfacff"/><stop offset=".6" stop-color="#5131f7"/><stop offset="1" stop-color="#230b68"/></linearGradient></defs><rect width="420" height="300" fill="url(#orb)"/><g transform="translate(253,140) rotate(-28)">';
 for(let i=0;i<60;i++){
  const a=(i/60)*Math.PI*2;
  s+='<ellipse cx="'+Math.round(99*Math.cos(a))+'" cy="'+Math.round(85*Math.sin(a))+'" rx="55" ry="75" transform="rotate('+Math.round(Math.sin(2*a)*60)+','+Math.round(99*Math.cos(a))+','+Math.round(85*Math.sin(a))+')" stroke="'+(i%6===0?'#edffba':'#280492')+'" stroke-width="2" fill="none"/>';
 }
 return cover(s+'</g>');
}
function watchSet(x){
 return '<a class="tv-set" href="/tv/?takeout='+x.slug+'"><span>▶ &nbsp;Watch on TV</span><small>'+two(x.ids.length)+' films</small></a>';
}
$('sets').innerHTML=sets.map((x,i)=>'<article class="tv-pack"><button class="set" aria-label="Open '+esc(x.name)+'" data-index="'+i+'"><span class="cover '+x.art+'">'+(i===0?disco():i===2?wire():'<img loading="lazy" src="assets/'+x.art+'.png" alt="">')+'<small>CTV &nbsp; / &nbsp; T'+two(i+1)+'</small><span class="album">'+x.cover+'</span><span class="circle">'+icon('arr')+'</span></span><span class="setdesc">'+esc(x.desc)+'</span></button>'+watchSet(x)+'</article>').join('');
$('count').textContent=films.size+' videos';
const panel=$('panel'), content=$('body');
let spot=0,lastRandom='',touch=null,queue=null;
const original=(id,time=0)=>'https://www.youtube.com/watch?v='+id+(time?'&amp;t='+time+'s':'');
const door=file=>'https://claudia.locker/locker/'+file;
function feature(i){
 spot=(i+stars.length)%stars.length;
 const x=stars[spot], [path,label]=films.get(x.id).doors[0];
 const city=x.id==='XWq-simOvvs';
 $('spotlight').classList.toggle('second',city);
 $('spotlight').classList.toggle('telephone',x.id==='s8Fh_LgNX3A');
 $('spotlight').style.setProperty('--slide',spot);
 $('noteKind').textContent=x.scenes?'Scenes':'Lyrics';
 $('number').textContent=label.split(' ')[0]; $('profile').href=door(path);
 $('name').textContent=x.name;$('hook').textContent=x.hook;
 $('song').textContent='Play '+x.song;
 $('quick-bell').hidden=!city;
 $('current').textContent=two(spot+1);
 $('facts').textContent=[x.release,x.format||'Illustrated',x.time].join('  /  ');
}
feature(0);
$('previous').onclick=()=>feature(spot-1);
$('next').onclick=()=>feature(spot+1);
$('spotlight').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
$('spotlight').addEventListener('touchend',e=>{
 if(!touch)return;
 const t=e.changedTouches[0], dx=touch.clientX-t.clientX;
 if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(touch.clientY-t.clientY))feature(spot+Math.sign(dx));
 touch=null;
});
function menu(open){
 $('nav').classList.toggle('open',open);$('menu').setAttribute('aria-expanded',String(open));
 $('menu').innerHTML=icon(open?'close':'more');
}
$('menu').onclick=()=>menu(!$('nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.composedPath().includes($('menu'))&&$('nav').classList.contains('open'))menu(false)});
// Browsing and playback never share a content slot. A dock changes only
// the dialog presentation, never the iframe's parent or source.
const picker=$('picker'),options=$('options'),tuckButton=$('tuck'),bigger=$('bigger');
const handoff=window.deckwaveHandoff($('handoff'));
let api=null,current=null,selection=null;
// Follow a Takeout's own order, then visit the nearest untouched theme.
// Club and machine songs share an edge. The voicemail and origin sets tell
// personal stories. A mid-set start leaves the earlier tracks for later.
const affinity={club:['wire','tape','sky'],wire:['club','tape','sky'],sky:['tape','club','wire'],tape:['sky','wire','club']};
const seen=new Set(),visited=new Set(),unavailable=new Set();
const setOf=id=>sets.find(s=>s.ids.includes(id));
let continuous=true;
function following(){
 const home=setOf(current);
 const order=home?[home.art,...affinity[home.art]]:['sky','tape','wire','club'];
 const choices=order.map(art=>sets.find(s=>s.art===art)).filter(Boolean);
 const first=ids=>ids.find(id=>id!==current&&!seen.has(id)&&!unavailable.has(id));
 const remaining=home?first(home.ids.slice(home.ids.indexOf(current)+1)):null;
 if(remaining)return remaining;
 for(const set of choices){
   if(visited.has(set.art))continue;
   const id=first(set.ids);if(id)return id;
 }
 return first(choices.flatMap(s=>s.ids))||first(stars.map(f=>f.id));
}
function planNext(){
 let id=following();
 if(!id&&seen.size>1){
   seen.clear();visited.clear();seen.add(current);
   const home=setOf(current);if(home)visited.add(home.art);
   id=following();
 }
 return id;
}
function show(mode,context,markup){
 if(mode!=='list')selection=null;
 $('section').textContent=context;
 options.innerHTML=markup;
 if(!picker.open){
   if(panel.open)picker.show();else picker.showModal();
 }
 picker.scrollTop=0;
 (mode==='search'?$('query'):$('back-to-page')).focus({preventScroll:true});
}
$('back-to-page').onclick=()=>picker.close();
picker.onclose=()=>{if(!picker.open)options.replaceChildren()};
function showFilm(context,markup){
 releaseIllustrated?.();
 $('context').textContent=context;
 content.innerHTML=markup;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
 if(!panel.classList.contains('tucked'))$('dismiss').focus({preventScroll:true});
}
function stopFilm(){
 handoff.finish();
 releaseIllustrated?.();
 panel.close();
 content.replaceChildren();
 panel.classList.remove('tucked','cinema');
 bigger.setAttribute('aria-pressed','false');
 bigger.querySelector('span').textContent='Embiggen';
 bigger.title='Embiggen player';
 tuckButton.querySelector('span').textContent='Tuck';
 tuckButton.title='Tuck into corner';
 current=queue=null;
 seen.clear();visited.clear();unavailable.clear();
}
function tuck(on){
 if(!panel.open||fromDisk)return;
 picker.close();
 panel.close();
 panel.classList.toggle('tucked',on);
 tuckButton.querySelector('span').textContent=on?'Restore':'Tuck';
 tuckButton.title=on?'Restore player':'Tuck into corner';
 if(on)panel.show();else panel.showModal();
 panel.scrollTop=0;
 tuckButton.focus({preventScroll:true});
}
function backdrop(dialog,exit){
 dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const b=dialog.getBoundingClientRect();
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)exit();
 });
}
backdrop(panel,()=>fromDisk?stopFilm():tuck(true));
backdrop(picker,()=>picker.close());
panel.addEventListener('cancel',e=>{e.preventDefault();stopFilm()});
$('dismiss').onclick=stopFilm;
tuckButton.hidden=bigger.hidden=fromDisk;
tuckButton.onclick=()=>tuck(!panel.classList.contains('tucked'));
bigger.onclick=()=>{
 const big=panel.classList.toggle('cinema');
 bigger.setAttribute('aria-pressed',String(big));
 bigger.querySelector('span').textContent=big?'Ensmallen':'Embiggen';
 bigger.title=big?'Ensmallen player':'Embiggen player';
 panel.scrollTop=0;
};
document.addEventListener('pointerdown',e=>{
 if(!panel.classList.contains('tucked'))return;
 if(picker.open&&!e.composedPath().includes(picker))picker.close();
});
function queues(s,active){
 return s.ids.map((id,i)=>{
 let f=films.get(id);
 return '<button class="queue'+(active===id?' current':'')+'" data-play="'+id+'" '+(active===id?'aria-current="true"':'')+'><span class="over">'+two(i+1)+'</span><span><strong>'+esc(f.title)+'</strong><span class="over">'+esc(f.by)+'</span></span>'+icon('play')+'</button>';
 }).join('');
}
function openSet(s){
 selection=s;
 show('list','Claudia Takeouts / '+two(s.ids.length)+' films','<h2 id="title">'+esc(s.name)+'</h2><p class="intro">'+esc(s.lead)+'</p>'+watchSet(s)+queues(s,'')+'<p class="intro">Pick a film to watch the maker’s original on YouTube.</p>');
}
$('sets').onclick=e=>{const item=e.target.closest('.set');if(item)openSet(sets[+item.dataset.index])};
function play(id,time=0,mixed=false,direct=false,set=null){
 picker.close();
 if(panel.classList.contains('tucked'))tuck(false);
 if(current===id&&!time&&!mixed&&queue===set&&panel.open){panel.scrollTop=0;return}
 handoff.change(api,()=>openFilm(id,time,mixed,direct,set));
}
function openFilm(id,time,mixed,direct,set){
 queue=set;current=id;
 seen.add(id);unavailable.delete(id);
 const home=setOf(id);if(home)visited.add(home.art);
 const next=planNext();
 const f=films.get(id),star=stars.find(s=>s.id===id);
 const name=star?star.song+' · '+star.name:esc(f.title);
 const footer=queue?queues(queue,id):'';
 const onward=fromDisk?'':'<div class="onward"><button id="skip" '+(next?'':'disabled')+'>'+
   (next?'<span>Up next · '+esc(setOf(next)?.name||stars.find(s=>s.id===next)?.format||'Illustrated')+'</span>'+esc(films.get(next).title):'No more playable films')+
   '</button><label><input id="continuous" type="checkbox" '+(continuous?'checked':'')+'> Autoplay next</label></div>';
 showFilm(queue?queue.name+' / '+f.by:star?(star.format||'Illustrated')+' / '+star.release:f.by,
 '<h2 id="film-title">'+name+'</h2><div id="screen"></div><div class="listenline"><a class="source" href="'+original(id,time)+'" target="_blank" rel="noopener">Watch on YouTube ↗</a>'+f.doors.map(([file,label])=>'<a href="'+door(file)+'" target="_blank" rel="noopener">Locker '+esc(label.split(' ')[0])+' ↗</a>').join('')+'</div><div class="aw-slot" hidden></div>'+
 onward+(mixed?'<button id="again" class="quiet">'+icon('mix')+'Another pick</button>':'')+footer);
 window.AstraWindow?.show(panel.querySelector('.aw-slot'), id, f.title);
 if(mixed)$('again').onclick=randomFilm;
 if(fromDisk){
   $('screen').className='disk';
   $('screen').innerHTML='<a class="solid" rel="noopener" target="_blank" href="'+original(id,time)+'">'+icon('play')+'Open on YouTube'+(time?' at '+Math.floor(time/60)+':'+two(time%60):'')+'</a>';
   return;
 }
 const player=document.createElement('iframe');
 player.title='YouTube · '+f.title;
 player.referrerPolicy='strict-origin-when-cross-origin';
 player.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
 player.allowFullscreen=true;
 $('skip').onclick=()=>{if(next)play(next,0,false,false,setOf(next))};
 const changing=!$('handoff').hidden;
 const start='autoplay='+(direct||changing?'0':'1')+'&enablejsapi=1&origin='+encodeURIComponent(location.origin);
 player.src='https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0&'+start+(time?'&start='+time:'');
 const begin=prepareIllustrated(player,id,direct,changing,next);
 $('screen').append(player);
 begin?.();
}
// The direct link can arrive without a user gesture. One player owns both
// the picture and the clock, including during muted autoplay.
let releaseIllustrated=null,ytReady=null;
function loadPlayerAPI(){
 if(window.YT?.Player)return Promise.resolve(window.YT);
 if(!ytReady){
   ytReady=new Promise((resolve,reject)=>{
     const prior=window.onYouTubeIframeAPIReady;
     window.onYouTubeIframeAPIReady=()=>{resolve(window.YT);prior?.()};
     const script=document.createElement('script');
     script.src='https://www.youtube.com/iframe_api';
     script.onerror=()=>{ytReady=null;script.remove();reject(Error('Player API unavailable'))};
     document.head.append(script);
   });
 }
 return ytReady;
}
function prepareIllustrated(frame,id,direct,changing,next){
 const context=$('context'),heading=context.textContent;
 panel.classList.add('by-name');
 const sound=document.createElement('button');
 sound.id='sound';sound.type='button';sound.hidden=true;
 sound.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3zM17 9l5 6m0-6-5 6"/></svg><span>Turn sound on</span><span class="sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>';
 const bars=Array.from(sound.querySelectorAll('i')),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const label=sound.querySelector('span');
 panel.querySelector('.player-tools').before(sound);
 let rack,poll,started=false,triedMuted=false,closed=false;
 const active=()=>!closed&&panel.open&&frame.isConnected;
 let waiting=false,observer,retry;
 function cancelNext(){
   waiting=false;clearTimeout(retry);observer?.disconnect();
   document.removeEventListener('visibilitychange',advance);
 }
 function advance(){
   if(!active()||!waiting||!continuous||document.hidden)return;
   if(!panel.classList.contains('tucked'))panel.scrollTop=0;
   const b=frame.getBoundingClientRect(),p=panel.getBoundingClientRect();
   const width=Math.min(innerWidth,b.right,p.right)-Math.max(0,b.left,p.left);
   const height=Math.min(innerHeight,b.bottom,p.bottom)-Math.max(0,b.top,p.top);
   if(width<=0||height<=0||width*height<b.width*b.height*.5)return;
   cancelNext();
   handoff.change(api,()=>openFilm(next,0,false,false,setOf(next)));
 }
 function scheduleNext(delay=0){
   if(!continuous||!next||waiting||!$('handoff').hidden&&document.documentElement.dataset.cue==='out')return;
   waiting=true;
   retry=setTimeout(()=>{
     if(!active()||!waiting)return;
     document.addEventListener('visibilitychange',advance);
     if(window.IntersectionObserver){
       observer=new IntersectionObserver(advance,{threshold:.5});observer.observe(frame);
     }
     advance();
   },delay);
 }
 $('continuous').onchange=e=>{continuous=e.target.checked;if(!continuous)cancelNext()};
 function promptForSound(value){
   if(!closed&&sound.hidden===!value&&(!value||label.textContent===value))return;
   sound.hidden=!value;
   context.textContent=value==='Turn sound on'?'Sound off':value?'Playback paused':heading;
   if(value)label.textContent=value;
   panel.classList.toggle('sound-off',!!value);
   rack?.update();
 }
 function reportVolume(){
   if(!active()||!started||!api?.getPlayerState)return;
   const state=api.getPlayerState();
   if(state===0||state===-1||state===5){promptForSound(null);return}
   promptForSound(api.isMuted()||api.getVolume()===0?'Turn sound on':null);
 }
 // Seven groups of FFT bins from the measured track. Only the halo and
 // miniature spectrum move. The hit area and text contrast stay constant.
 const edges=[1,4,8,16,32,64,128,240];
 function pulse(D){
   if(sound.hidden||motion.matches)return;
   let bass=0;
   for(let i=0;i<bars.length;i++){
     let peak=0;
     if(D)for(let k=edges[i];k<edges[i+1];k++)peak=Math.max(peak,D.freq[k]);
     const level=peak/255;
     bars[i].style.transform='scaleY('+(.14+.86*level*level)+')';
     if(i<2)bass=Math.max(bass,level);
   }
   sound.style.setProperty('--hit',String(bass*bass));
 }
 try{rack=window.DWTV?.setup({screen:$('screen'),id,pulse})}catch{}
 const credit=document.createElement('a');
 credit.href='https://github.com/claudiaverse/claudiaverse.com/tree/main/assets/deckwave';
 credit.textContent='DECKWAVE.FM source ↗';credit.target='_blank';credit.rel='noopener';
 if(rack)$('screen').closest('.dw-rack').nextElementSibling.append(credit);
 sound.onclick=()=>{
   if(!active()||!api?.unMute)return;
   api.unMute();
   if(api.getVolume()===0)api.setVolume(75);
   if(api.getPlayerState()!==YT.PlayerState.PLAYING)api.playVideo();
 };
 releaseIllustrated=()=>{
   cancelNext();
   closed=true;clearInterval(poll);rack?.dispose();
   panel.classList.remove('by-name','sound-off');sound.remove();
   try{api?.destroy()}catch{}
   api=null;
   if(direct){
     const url=new URL(location.href);url.searchParams.delete('play');
     history.replaceState(history.state,'',url);
   }
   releaseIllustrated=null;
 };
 return ()=>loadPlayerAPI().then(YT=>{
   if(!active())return;
   api=new YT.Player(frame,{events:{
     onReady:({target})=>{
       if(!active())return;
       handoff.ready(target);
       if(direct||changing)target.playVideo();
       rack?.bind(target);
       if(target.getPlayerState()===YT.PlayerState.PLAYING)started=true;
       reportVolume();
       // Native player mute and volume controls do not change play state.
       poll=setInterval(reportVolume,200);
     },
     onAutoplayBlocked:({target})=>{
       if(!active()||started)return;
       handoff.finish();
       if(triedMuted){promptForSound('Play video');return}
       triedMuted=true;
       target.mute();target.playVideo();
       promptForSound('Turn sound on');
     },
     onStateChange:({data})=>{
       if(!active())return;
       if(data===YT.PlayerState.PLAYING){cancelNext();started=true;handoff.playing(api)}
       if(data===YT.PlayerState.ENDED&&started)scheduleNext();
       reportVolume();
       rack?.update();
     },
     onError:({data})=>{
       if(!active())return;
       handoff.finish();clearInterval(poll);promptForSound(null);rack?.dispose();
       if([100,101,150].includes(data)){
         unavailable.add(id);
         context.textContent=continuous&&next?'Embed unavailable · Moving on':'Embed unavailable';
         scheduleNext(1500);
       }
     }
   }});
 }).catch(()=>{if(active()){handoff.finish();rack?.dispose()}});
}

$('watch').onclick=()=>play(stars[spot].id);
$('quick-bell').onclick=()=>play('s8Fh_LgNX3A');
function randomFilm(){
 const pool=[...new Set(sets.flatMap(s=>s.ids).concat(stars.map(s=>s.id)))].filter(k=>k!==lastRandom);
 lastRandom=pool[Math.floor(Math.random()*pool.length)];
 play(lastRandom,0,true);
}
$('shuffle').onclick=randomFilm;
options.onclick=e=>{
 const item=e.target.closest('[data-play]');
 if(item)play(item.dataset.play,Number(item.dataset.time)||0,false,false,selection);
};
content.onclick=e=>{
 const item=e.target.closest('[data-play]');
 if(item)play(item.dataset.play,0,false,false,queue);
};
$('notes').onclick=()=>{
 const s=stars[spot];
 show('story',s.name+' / '+s.release,'<h2 id="title">'+s.song+'</h2><p class="intro">'+s.story+'</p><div class="listenline"><span>Jump to a '+(s.scenes?'scene':'line')+' in the film</span><a class="source" href="'+$('profile').href+'">Visit her locker ↗</a></div>'+
 (s.scenes||SONGS[s.id]).map(([sec,line])=>'<button class="timed" data-play="'+s.id+'" data-time="'+sec+'"><span class="over">'+Math.floor(sec/60)+':'+two(sec%60)+'</span>'+esc(line)+'</button>').join(''));
};
function clean(s){
 // Treat dotted initials as a name and keep version numbers together.
 const text=s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/\b(?:[a-z]\.)+[a-z]\b\.?/g,name=>name.replace(/\./g,''));
 return (text.match(/\d+(?:\.\d+)+|[a-z0-9\u00c0-\uffff]+/g)||[]).join(' ');
}
const entries=[...films.values()].map(f=>{
 const title=clean([f.title,f.by,...f.doors.map(plateDigit)].join(' '));
 const cast=clean([...f.doors.map(d=>d[1]),f.id==='s8Fh_LgNX3A'?'Astra Bell 6.3':''].join(' '));
 return [f,title,cast];
});
function searchFilms(){
 const words=clean($('query').value).split(/\s+/);
 // Give a named film priority over other films featuring its character.
 const query=words.join(' ');
 const direct=entries.filter(([f,title])=>words.every(w=>title.includes(w)) ||
  f.doors.some(([,label])=>clean(label.replace(/^\d{6}\s+/,''))===query));
 const matches=direct.length?direct:entries.filter(([,title,cast])=>words.every(w=>title.includes(w)||cast.includes(w)));
 const redacted='5GgNIOJFb_g';
 const hint=matches.some(([f])=>f.id===redacted)?' · Redacted films open their Locker records':' · Titles open YouTube';
 $('match').textContent=matches.length?matches.length+(matches.length===1?' video':' videos')+hint:'No match. Try a shorter title or a six-digit locker number.';
 $('hits').innerHTML=matches.map(([f])=>{
   const archived=f.id===redacted;
   const href=archived?'https://claudia.locker/locker/astra-blue-astra-blue.html#v-'+redacted:original(f.id);
   const meta=[f.by,...f.doors.map(plateDigit).filter(Boolean)];
   if(f.id==='rjikMGZupo0')meta.unshift('Rapid flashing lights, especially at 4:16');
   if(archived)meta.unshift('REDACTED · Locker record');
   const primary='<a target="_blank" rel="noopener" href="'+href+'"><span><strong>'+esc(f.title)+'</strong><small>'+esc(meta.join(' · '))+'</small></span>'+icon('ext')+'</a>';
   if(archived || !window.AstraWindow?.has?.(f.id))return primary;
   const reader='<a class="film-note" href="/window/#'+f.id+'" target="_blank" rel="noopener noreferrer" aria-label="Open Astra’s Window for '+esc(f.title)+' in a new tab">Window ↗</a>';
   return '<div class="film-pair">'+primary+reader+'</div>';
 }).join('');
 const term=$('query').value.trim();
 $('gloss').href='terms/'+(term?'?q='+encodeURIComponent(term):'');
 $('gloss').textContent=term?'Look up “'+term.slice(0,48)+'” in the termbase ↗':'Looking for a definition? Open the termbase ↗';
 $('hits').scrollTop=0;
}
function search(){
 show('search','Claudia.locker / Film finder','<h2 id="title">Who’s playing?</h2><input placeholder="Song, character, maker or number" type="search" id="query" aria-label="Search films and makers" autocomplete="off"><div aria-live="polite" id="match"></div><a id="gloss" href="terms/"></a><div class="results" id="hits"></div>');
 $('query').oninput=searchFilms; searchFilms();
}
$('find').onclick=$('browse').onclick=search;
$('about').onclick=()=>show('info','About the project','<div class="prose"><h2 id="title">One character. Who’s singing?</h2><p>Claudia started with <a href="https://claudia.gallery/">anabology</a>. Other makers gave her different jobs, voices, hair clips, and very strong opinions. This is an independent fan project from Deckwave.</p><h3>Follow a song</h3><p>The spotlights are our illustrated films, made with AI assistance and music and vocals generated with Suno. The Takeouts are listening guides to individual videos. Choosing a film loads YouTube. Search links straight to the originals.</p><h3>Follow a maker</h3><p>Search '+films.size+' films, including three AEBFox picks beyond the <a href="https://claudia.locker/films.html">Claudia.locker index</a>. For source notes and corrections, visit <a href="https://claudia.locker/for-makers.html">the maker page</a>. Each creator sets the terms for their work.</p></div>');
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&picker.open){e.preventDefault();picker.close();return}
 if(e.key==='Escape'&&panel.open){e.preventDefault();stopFilm();return}
 if(e.altKey||e.ctrlKey||e.metaKey||picker.open||panel.matches(':modal'))return;
 if(e.key==='/'){e.preventDefault();search()}
 if(e.key==='Escape')menu(false);
 if($('spotlight').getBoundingClientRect().bottom>140&&['ArrowRight','ArrowLeft'].includes(e.key)){
  e.preventDefault(); feature(spot+(e.key==='ArrowRight'?1:-1));
 }
});
if(new URLSearchParams(location.search).get('play')==='by-name'){
 feature(stars.findIndex(s=>s.id==='s8Fh_LgNX3A'));
 play('s8Fh_LgNX3A',0,false,true);
}
