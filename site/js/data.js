/* Brezel — German A1 course content.
   words:  [German, English]
   sents:  [German, English, [optional alternative German answers]]
   voice lessons: turns of { t: tutor line, te: its English, cue: what to say (English), say: expected German } */
window.COURSE = [
  {
    id: 'u1', title: 'Erste Worte', en: 'First words', icon: 'message',
    lessons: [
      {
        id: 'u1a', title: 'Hallo!', en: 'Hello and goodbye', icon: 'message',
        tip: 'German is pronounced much as it is written. “Tschüss” sounds like “chooss”, and the ü is an “ee” said with rounded lips.',
        words: [['Hallo', 'hello'], ['Tschüss', 'bye'], ['ja', 'yes'], ['nein', 'no'], ['danke', 'thank you'], ['bitte', 'please']],
        sents: [
          ['Guten Morgen', 'Good morning'],
          ['Guten Tag', 'Good day'],
          ['Guten Abend', 'Good evening'],
          ['Gute Nacht', 'Good night'],
          ['Ja, bitte', 'Yes, please'],
          ['Nein, danke', 'No, thank you']
        ]
      },
      {
        id: 'u1b', title: 'Wie geht’s?', en: 'How are you?', icon: 'smile',
        tip: 'Germans say “Mir geht es gut” — literally “to me it goes well”. “Wie geht’s?” is the short, friendly form of “Wie geht es dir?”.',
        words: [['Wie geht’s?', 'How are you?'], ['gut', 'good'], ['schlecht', 'bad'], ['sehr', 'very'], ['und', 'and'], ['auch', 'also']],
        sents: [
          ['Wie geht es dir?', 'How are you?', ['Wie geht’s?', 'Wie geht es dir']],
          ['Mir geht es gut', 'I am fine', ['Es geht mir gut']],
          ['Sehr gut, danke', 'Very good, thanks'],
          ['Und dir?', 'And you?'],
          ['Mir geht es auch gut', 'I am fine too', ['Es geht mir auch gut']]
        ]
      },
      {
        id: 'u1c', title: 'Ich bin …', en: 'Introducing yourself', icon: 'user',
        tip: 'The letter ß is a sharp “s”, so “heiße” sounds like “high-seh”. You can type “ss” if you have no ß key. Verbs change with the person: ich bin, du bist.',
        words: [['ich', 'I'], ['du', 'you'], ['ich bin', 'I am'], ['du bist', 'you are'], ['ich heiße', 'my name is'], ['wer', 'who']],
        sents: [
          ['Ich heiße Anna', 'My name is Anna'],
          ['Wie heißt du?', 'What is your name?'],
          ['Ich bin Paul', 'I am Paul'],
          ['Wer bist du?', 'Who are you?'],
          ['Freut mich', 'Nice to meet you']
        ]
      },
      {
        id: 'u1v', voice: true, title: 'Im Café', en: 'Voice lesson: meeting someone', icon: 'mic',
        scene: 'You sit down next to Lena in a café. She says hello.',
        turns: [
          { t: 'Hallo! Guten Tag!', te: 'Hello! Good day!', cue: 'Greet her back: “Hello! Good day!”', say: 'Hallo! Guten Tag!' },
          { t: 'Ich heiße Lena. Wie heißt du?', te: 'My name is Lena. What is your name?', cue: 'Say: “My name is Alex.”', say: 'Ich heiße Alex' },
          { t: 'Freut mich, Alex! Wie geht es dir?', te: 'Nice to meet you, Alex! How are you?', cue: 'Say: “I am fine, thanks. And you?”', say: 'Mir geht es gut, danke. Und dir?' },
          { t: 'Auch gut, danke. Tschüss!', te: 'Fine too, thanks. Bye!', cue: 'Say goodbye: “Bye! Good night!”', say: 'Tschüss! Gute Nacht!' }
        ]
      }
    ]
  },
  {
    id: 'u2', title: 'Menschen', en: 'People and family', icon: 'users',
    lessons: [
      {
        id: 'u2a', title: 'Die Familie', en: 'Family', icon: 'users',
        tip: 'Every German noun has a capital letter and a gender: der (masculine), die (feminine) or das (neuter). Learn the article with the word — “die Mutter”, not just “Mutter”.',
        words: [['die Mutter', 'the mother'], ['der Vater', 'the father'], ['die Schwester', 'the sister'], ['der Bruder', 'the brother'], ['das Kind', 'the child'], ['die Familie', 'the family']],
        sents: [
          ['Das ist meine Mutter', 'This is my mother'],
          ['Das ist mein Vater', 'This is my father'],
          ['Ich habe eine Schwester', 'I have a sister'],
          ['Ich habe einen Bruder', 'I have a brother'],
          ['Meine Familie ist groß', 'My family is big']
        ]
      },
      {
        id: 'u2b', title: 'Leute', en: 'People', icon: 'users',
        tip: '“mein” becomes “meine” before feminine nouns: mein Freund, meine Freundin. “sie” means “she”; “er” means “he”.',
        words: [['der Mann', 'the man'], ['die Frau', 'the woman'], ['der Freund', 'the friend (male)'], ['die Freundin', 'the friend (female)'], ['er', 'he'], ['sie', 'she']],
        sents: [
          ['Er ist mein Freund', 'He is my friend'],
          ['Sie ist meine Freundin', 'She is my friend'],
          ['Der Mann ist nett', 'The man is nice'],
          ['Die Frau heißt Maria', 'The woman is called Maria'],
          ['Das Kind ist klein', 'The child is small']
        ]
      },
      {
        id: 'u2c', title: 'Woher kommst du?', en: 'Where are you from?', icon: 'globe',
        tip: 'W is pronounced like an English “v”: “wo” sounds like “vo”. Use “aus” for where you come from and “in” for where you live.',
        words: [['wo', 'where'], ['woher', 'where from'], ['ich komme', 'I come'], ['ich wohne', 'I live'], ['aus', 'from'], ['Deutschland', 'Germany']],
        sents: [
          ['Woher kommst du?', 'Where are you from?'],
          ['Ich komme aus England', 'I come from England'],
          ['Wo wohnst du?', 'Where do you live?'],
          ['Ich wohne in Berlin', 'I live in Berlin'],
          ['Ich spreche ein bisschen Deutsch', 'I speak a little German']
        ]
      },
      {
        id: 'u2v', voice: true, title: 'Die neue Nachbarin', en: 'Voice lesson: a new neighbour', icon: 'mic',
        scene: 'Your new neighbour, Frau Becker, stops you on the stairs for a chat.',
        turns: [
          { t: 'Hallo! Woher kommst du?', te: 'Hello! Where are you from?', cue: 'Say: “I come from England.”', say: 'Ich komme aus England' },
          { t: 'Ah, schön! Und wo wohnst du jetzt?', te: 'Ah, lovely! And where do you live now?', cue: 'Say: “I live in Berlin.”', say: 'Ich wohne in Berlin' },
          { t: 'Hast du Familie hier?', te: 'Do you have family here?', cue: 'Say: “Yes, I have a brother.”', say: 'Ja, ich habe einen Bruder' },
          { t: 'Und sprichst du Deutsch?', te: 'And do you speak German?', cue: 'Say: “I speak a little German.”', say: 'Ich spreche ein bisschen Deutsch' }
        ]
      }
    ]
  },
  {
    id: 'u3', title: 'Zahlen & Zeit', en: 'Numbers and time', icon: 'hash',
    lessons: [
      {
        id: 'u3a', title: 'Eins bis sechs', en: 'Numbers 1–6', icon: 'dice',
        tip: '“ei” always sounds like English “eye” (eins, zwei, drei) and “ie” like “ee” (vier, sieben). Z is pronounced “ts”: zwei = “tsvy”.',
        words: [['eins', 'one'], ['zwei', 'two'], ['drei', 'three'], ['vier', 'four'], ['fünf', 'five'], ['sechs', 'six']],
        sents: [
          ['Eins, zwei, drei', 'One, two, three'],
          ['Ich habe drei Kinder', 'I have three children'],
          ['Vier und zwei ist sechs', 'Four and two is six'],
          ['Ich habe fünf Freunde', 'I have five friends'],
          ['Zwei Kaffee, bitte', 'Two coffees, please']
        ]
      },
      {
        id: 'u3b', title: 'Sieben bis zwölf', en: 'Numbers 7–12', icon: 'hash',
        tip: 'To give an age, German uses “sein” (to be), just like English: “Ich bin zehn Jahre alt” — I am ten years old.',
        words: [['sieben', 'seven'], ['acht', 'eight'], ['neun', 'nine'], ['zehn', 'ten'], ['elf', 'eleven'], ['zwölf', 'twelve']],
        sents: [
          ['Wie alt bist du?', 'How old are you?'],
          ['Das Kind ist acht Jahre alt', 'The child is eight years old'],
          ['Sieben und drei ist zehn', 'Seven and three is ten'],
          ['Ich habe zwölf Euro', 'I have twelve euros'],
          ['Elf Freunde kommen', 'Eleven friends are coming']
        ]
      },
      {
        id: 'u3c', title: 'Die Zeit', en: 'Time', icon: 'clock',
        tip: '“Uhr” means both “clock” and “o’clock”: “Es ist drei Uhr” — it is three o’clock. “morgen” is tomorrow; “der Morgen” is the morning.',
        words: [['heute', 'today'], ['morgen', 'tomorrow'], ['jetzt', 'now'], ['die Uhr', 'the clock'], ['der Tag', 'the day'], ['die Woche', 'the week']],
        sents: [
          ['Wie spät ist es?', 'What time is it?'],
          ['Es ist drei Uhr', 'It is three o’clock'],
          ['Heute ist Montag', 'Today is Monday'],
          ['Bis morgen', 'See you tomorrow'],
          ['Ich habe jetzt Zeit', 'I have time now', ['Jetzt habe ich Zeit']]
        ]
      },
      {
        id: 'u3v', voice: true, title: 'Eine Verabredung', en: 'Voice lesson: making plans', icon: 'mic',
        scene: 'Your friend Jonas phones to arrange meeting up.',
        turns: [
          { t: 'Hallo! Hast du heute Zeit?', te: 'Hello! Do you have time today?', cue: 'Say: “Yes, I have time today.”', say: 'Ja, ich habe heute Zeit' },
          { t: 'Super! Wie spät ist es jetzt?', te: 'Great! What time is it now?', cue: 'Say: “It is four o’clock.”', say: 'Es ist vier Uhr' },
          { t: 'Treffen wir uns um sechs Uhr?', te: 'Shall we meet at six o’clock?', cue: 'Say: “Yes, six o’clock is good.”', say: 'Ja, sechs Uhr ist gut' },
          { t: 'Prima. Bis später!', te: 'Great. See you later!', cue: 'Say: “See you later! Bye!”', say: 'Bis später! Tschüss!' }
        ]
      }
    ]
  },
  {
    id: 'u4', title: 'Essen & Trinken', en: 'Food and drink', icon: 'utensils',
    lessons: [
      {
        id: 'u4a', title: 'Getränke', en: 'Drinks', icon: 'coffee',
        tip: '“Ich möchte …” (I would like …) is the polite way to order. Masculine nouns take “einen” after it: der Kaffee → Ich möchte einen Kaffee.',
        words: [['das Wasser', 'the water'], ['der Kaffee', 'the coffee'], ['der Tee', 'the tea'], ['die Milch', 'the milk'], ['das Bier', 'the beer'], ['der Saft', 'the juice']],
        sents: [
          ['Ich trinke Wasser', 'I drink water'],
          ['Ich möchte einen Kaffee', 'I would like a coffee'],
          ['Der Tee ist heiß', 'The tea is hot'],
          ['Trinkst du Milch?', 'Do you drink milk?'],
          ['Ein Bier, bitte', 'A beer, please']
        ]
      },
      {
        id: 'u4b', title: 'Essen', en: 'Food', icon: 'apple',
        tip: '“essen” (to eat) is irregular: ich esse, du isst. To say you are hungry, Germans “have hunger”: Ich habe Hunger.',
        words: [['das Brot', 'the bread'], ['der Käse', 'the cheese'], ['der Apfel', 'the apple'], ['das Ei', 'the egg'], ['die Suppe', 'the soup'], ['der Kuchen', 'the cake']],
        sents: [
          ['Ich esse Brot mit Käse', 'I eat bread with cheese'],
          ['Der Kuchen ist lecker', 'The cake is delicious'],
          ['Ich esse einen Apfel', 'I eat an apple'],
          ['Die Suppe ist heiß', 'The soup is hot'],
          ['Ich habe Hunger', 'I am hungry']
        ]
      },
      {
        id: 'u4c', title: 'Im Restaurant', en: 'At the restaurant', icon: 'utensils',
        tip: 'With strangers and staff, use the formal “Sie” (always capitalised) instead of “du”. “bitte” means both “please” and “you’re welcome”.',
        words: [['die Speisekarte', 'the menu'], ['die Rechnung', 'the bill'], ['der Tisch', 'the table'], ['lecker', 'delicious'], ['bestellen', 'to order'], ['zahlen', 'to pay']],
        sents: [
          ['Die Speisekarte, bitte', 'The menu, please'],
          ['Ich möchte bestellen', 'I would like to order'],
          ['Die Rechnung, bitte', 'The bill, please'],
          ['Das ist sehr lecker', 'That is very delicious'],
          ['Einen Tisch für zwei, bitte', 'A table for two, please']
        ]
      },
      {
        id: 'u4v', voice: true, title: 'Im Restaurant', en: 'Voice lesson: ordering a meal', icon: 'mic',
        scene: 'You are at a restaurant in Munich. The waiter comes to your table.',
        turns: [
          { t: 'Guten Abend! Was möchten Sie trinken?', te: 'Good evening! What would you like to drink?', cue: 'Say: “I would like a water, please.”', say: 'Ich möchte ein Wasser, bitte' },
          { t: 'Gern. Und was möchten Sie essen?', te: 'Certainly. And what would you like to eat?', cue: 'Say: “I would like the soup, please.”', say: 'Ich möchte die Suppe, bitte' },
          { t: 'Schmeckt es Ihnen?', te: 'Are you enjoying it?', cue: 'Say: “Yes, that is very delicious.”', say: 'Ja, das ist sehr lecker' },
          { t: 'Möchten Sie noch etwas?', te: 'Would you like anything else?', cue: 'Say: “No, thank you. The bill, please.”', say: 'Nein, danke. Die Rechnung, bitte' }
        ]
      }
    ]
  },
  {
    id: 'u5', title: 'Alltag', en: 'Everyday life', icon: 'home',
    lessons: [
      {
        id: 'u5a', title: 'Verben', en: 'Everyday verbs', icon: 'activity',
        tip: 'Regular verbs follow one pattern: drop -en and add -e for “ich” (ich lerne), -st for “du” (du lernst), -en for “wir” (wir lernen). German has no “-ing” form: “Ich lerne” is both “I learn” and “I am learning”.',
        words: [['gehen', 'to go'], ['machen', 'to do'], ['lernen', 'to learn'], ['arbeiten', 'to work'], ['spielen', 'to play'], ['lesen', 'to read']],
        sents: [
          ['Ich lerne Deutsch', 'I am learning German'],
          ['Ich gehe nach Hause', 'I am going home'],
          ['Was machst du?', 'What are you doing?'],
          ['Ich arbeite heute', 'I am working today', ['Heute arbeite ich']],
          ['Wir spielen Fußball', 'We play football']
        ]
      },
      {
        id: 'u5b', title: 'Zu Hause', en: 'At home', icon: 'home',
        tip: '“nach Hause” means (going) home; “zu Hause” means (being) at home. The “ch” in Küche is a soft hiss, like the “h” in “huge”.',
        words: [['das Haus', 'the house'], ['die Wohnung', 'the flat'], ['das Zimmer', 'the room'], ['die Küche', 'the kitchen'], ['das Bett', 'the bed'], ['die Tür', 'the door']],
        sents: [
          ['Das Haus ist groß', 'The house is big'],
          ['Meine Wohnung ist klein', 'My flat is small'],
          ['Die Küche ist schön', 'The kitchen is lovely'],
          ['Ich bin zu Hause', 'I am at home'],
          ['Das Zimmer hat ein Bett', 'The room has a bed']
        ]
      },
      {
        id: 'u5c', title: 'Was magst du?', en: 'Likes and hobbies', icon: 'music',
        tip: 'Two ways to say you like something: “Ich mag Musik” (I like music) for things, and verb + “gern” for activities — “Ich lese gern” (I like reading).',
        words: [['die Musik', 'the music'], ['das Buch', 'the book'], ['der Film', 'the film'], ['der Hund', 'the dog'], ['die Katze', 'the cat'], ['gern', 'gladly']],
        sents: [
          ['Ich mag Musik', 'I like music'],
          ['Ich lese gern Bücher', 'I like reading books'],
          ['Magst du Hunde?', 'Do you like dogs?'],
          ['Ich habe eine Katze', 'I have a cat'],
          ['Der Film ist gut', 'The film is good']
        ]
      },
      {
        id: 'u5v', voice: true, title: 'Hobbys', en: 'Voice lesson: talking about yourself', icon: 'mic',
        scene: 'At a German conversation evening, your partner Mia asks about your interests.',
        turns: [
          { t: 'Was machst du gern?', te: 'What do you like doing?', cue: 'Say: “I like reading books.”', say: 'Ich lese gern Bücher' },
          { t: 'Schön! Magst du auch Musik?', te: 'Nice! Do you like music too?', cue: 'Say: “Yes, I like music.”', say: 'Ja, ich mag Musik' },
          { t: 'Hast du ein Haustier?', te: 'Do you have a pet?', cue: 'Say: “Yes, I have a cat.”', say: 'Ja, ich habe eine Katze' },
          { t: 'Und was machst du heute?', te: 'And what are you doing today?', cue: 'Say: “I am learning German today.”', say: 'Ich lerne heute Deutsch' }
        ]
      }
    ]
  },
  {
    id: 'u6', title: 'Unterwegs', en: 'Out and about', icon: 'train',
    lessons: [
      {
        id: 'u6a', title: 'In der Stadt', en: 'In town', icon: 'building',
        tip: '“Wo ist …?” (Where is …?) is the most useful question for a traveller. “Entschuldigung” (excuse me) is the polite way to start.',
        words: [['der Bahnhof', 'the train station'], ['die Straße', 'the street'], ['der Supermarkt', 'the supermarket'], ['die Apotheke', 'the pharmacy'], ['das Hotel', 'the hotel'], ['die Bank', 'the bank']],
        sents: [
          ['Wo ist der Bahnhof?', 'Where is the train station?'],
          ['Das Hotel ist hier', 'The hotel is here'],
          ['Ich gehe zum Supermarkt', 'I am going to the supermarket'],
          ['Die Apotheke ist dort', 'The pharmacy is there'],
          ['Ich suche die Bank', 'I am looking for the bank']
        ]
      },
      {
        id: 'u6b', title: 'Richtungen', en: 'Directions', icon: 'compass',
        tip: 'Formal instructions put the verb first, then “Sie”: “Gehen Sie nach links” — go left. “geradeaus” is one word: straight ahead.',
        words: [['links', 'left'], ['rechts', 'right'], ['geradeaus', 'straight ahead'], ['hier', 'here'], ['dort', 'there'], ['weit', 'far']],
        sents: [
          ['Gehen Sie nach links', 'Go left'],
          ['Gehen Sie geradeaus', 'Go straight ahead'],
          ['Der Bahnhof ist rechts', 'The train station is on the right'],
          ['Ist es weit?', 'Is it far?'],
          ['Entschuldigung, wo ist die Toilette?', 'Excuse me, where is the toilet?']
        ]
      },
      {
        id: 'u6c', title: 'Einkaufen', en: 'Shopping', icon: 'bag',
        tip: '“kein” means “no” or “not a” before a noun: “Ich habe kein Geld” — I have no money. “zu” before an adjective means “too”: zu teuer.',
        words: [['kaufen', 'to buy'], ['kosten', 'to cost'], ['teuer', 'expensive'], ['billig', 'cheap'], ['das Geld', 'the money'], ['die Fahrkarte', 'the ticket']],
        sents: [
          ['Was kostet das?', 'How much is that?'],
          ['Das ist zu teuer', 'That is too expensive'],
          ['Ich möchte eine Fahrkarte kaufen', 'I would like to buy a ticket'],
          ['Ich habe kein Geld', 'I have no money'],
          ['Das kostet zehn Euro', 'That costs ten euros']
        ]
      },
      {
        id: 'u6v', voice: true, title: 'Nach dem Weg fragen', en: 'Voice lesson: asking the way', icon: 'mic',
        scene: 'You are lost in Hamburg. A passer-by notices and stops to help.',
        turns: [
          { t: 'Guten Tag! Kann ich Ihnen helfen?', te: 'Good day! Can I help you?', cue: 'Say: “Yes, please. Where is the train station?”', say: 'Ja, bitte. Wo ist der Bahnhof?' },
          { t: 'Gehen Sie geradeaus und dann nach links.', te: 'Go straight ahead and then left.', cue: 'Ask: “Is it far?”', say: 'Ist es weit?' },
          { t: 'Nein, nur fünf Minuten.', te: 'No, only five minutes.', cue: 'Say: “Thank you very much!”', say: 'Vielen Dank!' },
          { t: 'Gern geschehen. Auf Wiedersehen!', te: 'You’re welcome. Goodbye!', cue: 'Say: “Goodbye!”', say: 'Auf Wiedersehen!' }
        ]
      }
    ]
  }
];
