/* Georgian for strings the game builds while it runs. {0}, {1}... stand for the pieces; each piece is translated in
   turn (a name, "3 hides", another template). In the Georgian a piece can take a case ending: {0:gen} genitive
   (ბანაკი → ბანაკის), {0:dat} dative (→ ბანაკს), {0:erg} ergative (ფრიდონი → ფრიდონმა), {0:voc} vocative
   (ავთანდილი → ავთანდილ). Order matters: the first template that fits wins, so the catch-alls come last.
   The fixed strings are in the .txt files beside this one. */

export const TEMPLATES = [
  // ---------- duels ----------
  [
    'Blocked. His guard is {0}. Cut {1} instead: {{2}}.',
    'დაიბლოკა. ის {0} იფარავს თავს. ჩაუქნიე {1}: {{2}}.',
  ],
  ['Duel {0}', 'ორთაბრძოლა {0}'],
  ['{0}  ·  {1} against {2}', '{0}  ·  {1} და {2}'],
  [
    'Perfect parries: {0}     Hits taken: {1}     Time: {2} s',
    'ზუსტი მოგერიება: {0}     მიღებული დარტყმა: {1}     დრო: {2} წმ',
  ],
  ['{0} falls to one knee', '{0} მუხლზე დაეცა'],
  ['The {0} kneels in the dust, waiting.', '{0} მტვერში დაიჩოქა და ელის.'],
  ['The {0} throws down his sword and kneels.', '{0} ხმალს დააგდებს და დაიჩოქებს.'],

  // ---------- the field ----------
  ['the leader of a {0}', '{0:gen} ბელადი'],
  [
    'Spared the leader of a {0}. Sparing pays later.',
    'შეიწყალე {0:gen} ბელადი. შეწყალება მერე გადაგიხდის.',
  ],
  [
    'Cut down the leader of a {0}, and took his purse. (+{1})',
    'მოკალი {0:gen} ბელადი და ქისა წაართვი. (+{1})',
  ],
  ['{0} cleared', '{0} განადგურდა'],
  [
    'The road is safer. You take what they had: {0}.',
    'გზა ახლა უფრო უშიშარია. წაიღე, რაც ჰქონდათ: {0}.',
  ],
  [
    'The herds can graze here again. You take {0}.{1}',
    'ახლა აქ ჯოგი კვლავ თავისუფლად იძოვებს. წაიღე: {0}.{1}',
  ],
  [
    '{0}! You do not know me. You spared me once, when I was {1}. I have left that life, and I have asked for you on every road since.',
    '{0:voc}! შენ არ მიცნობ. ერთხელ შემიწყალე, როცა {1} ვიყავი. ის ცხოვრება მივატოვე და მას აქეთ ყველა გზაზე შენ გკითხულობდი.',
  ],
  [
    'Met again the man you spared, once {0}. He repaid you: {1}.',
    'კვლავ შეხვდი კაცს, რომელიც შეიწყალე, როცა {0} იყო. მან გადაგიხადა: {1}.',
  ],
  ['A scroll of verses ({0}/{1})', 'ლექსების გრაგნილი ({0}/{1})'],
  ['"{0}" (stanza {1}){2}', '„{0}“ (სტროფი {1}){2}'],
  [
    'You rest, and rise stronger. (+{0} max health)',
    'ისვენებ და ძალით აღსავსე დგები. (+{0} სიცოცხლე)',
  ],

  // ---------- Chapter 5's side games: before the '{0} gold' catch-all below, which would otherwise take them ----------
  ['A hard bargain! {0} gold', 'მაგრად ივაჭრე! {0} ოქრო'],
  ['Too cheap: {0} gold', 'ძალიან იაფად: {0} ოქრო'],
  ['Taken: {0} gold', 'შემოსავალი: {0} ოქრო'],
  ['{0}: walked away', '{0}: წავიდა'],
  ['{0}: {1} gold', '{0}: {1} ოქრო'],
  ['In all, {0} gold for your purse.', 'სულ {0} ოქრო შენი ქისისთვის.'],
  ['You loaded {0} bales; {1} loaded {2}.', 'შენ {0} ფუთი ჩატვირთე; {1:erg} — {2}.'],
  ['The quay: {0} paces ahead of him', 'ნავმისადგომამდე მას {0} ნაბიჯი აქვს'],

  // ---------- gear, buying and selling ----------
  ['{0} health per perfect parry', '{0} სიცოცხლე ყოველ ზუსტ მოგერიებაზე'],
  ['{0}% parry window', '{0}% მოგერიების დრო'],
  ['{0}% guard break', '{0}% დაცვის გარღვევა'],
  ['{0}% gold from loot', '{0}% ოქრო ნადავლიდან'],
  ['{0}% damage', '{0}% დარტყმის ძალა'],
  ['{0}% speed', '{0}% სისწრაფე'],
  ['{0}% guard', '{0}% დაცვა'],
  ['{0}% dodge', '{0}% აცილება'],
  ['{0} health', '{0} სიცოცხლე'],
  ['{0} gold', '{0} ოქრო'],
  ['{0} hides', '{0} ტყავი'],
  ['{0} steel', '{0} ფოლადი'],
  ['{0} silk', '{0} აბრეშუმი'],
  ['{0} pearls', '{0} მარგალიტი'],
  ['1 {0}', '1 {0}'],
  ['Trade with {0}', 'ვაჭრობა: {0}'],
  [
    'Find {0} more scrolls of verses to wear another charm.',
    'იპოვე კიდევ {0} ლექსების გრაგნილი, რომ კიდევ ერთი ავგაროზი ატარო.',
  ],
  ['You wear the {0}.', 'ახლა ატარებ: {0}.'],
  ['{0} scrolls of verses', '{0} ლექსების გრაგნილი'],
  ['Choose: {0}', 'აირჩიე: {0}'],
  ['{0}? Press Enter again.', '{0}? კიდევ ერთხელ დააჭირე Enter-ს.'],
  ['You put on the {0}.', 'ჩაიცვი: {0}.'],
  ['Buy the {0} for {1} gold', 'იყიდი: {0} — {1} ოქრო'],
  ['Bought 1 {0}.', 'იყიდე 1 {0}.'],
  ['Bought the {0}, and put it on.', 'იყიდე და ჩაიცვი: {0}.'],
  [
    'Bought the {0}. Your charm slots are full: change charms on the gear screen (I).',
    'იყიდე: {0}. ავგაროზის ადგილები სავსეა: ავგაროზები აღჭურვილობის ეკრანზე გამოცვალე (I).',
  ],
  ['Bought the {0}.', 'იყიდე: {0}.'],
  ['Sell the {0} for {1} gold', 'გაყიდი: {0} — {1} ოქრო'],
  ['Sold 1 {0} for {1} gold.', 'გაყიდე 1 {0} — {1} ოქროდ.'],
  ['Sold the {0} for {1} gold.', 'გაყიდე: {0} — {1} ოქროდ.'],
  ['Have the {0} made better', 'გაუმჯობესება: {0}'],
  ['The {0} is better for it: grade {1}.', '{0} გაუმჯობესდა: ხარისხი {1}.'],
  ['{0} trades', '{0} ვაჭრობს'],
  ['→ grade {0}', '→ ხარისხი {0}'],
  ['To grade {0}:', 'ხარისხი {0}:'],
  ['{0} (you have {1})', '{0} (გაქვს {1})'],
  [
    'A / D  page      W / S  choose      Enter  {0}      Esc  leave',
    'A / D  გვერდი      W / S  არჩევა      Enter  {0}      Esc  წასვლა',
  ],

  // ---------- title, menus, ledger ----------
  ['Chapter {0}: not reached yet', 'თავი {0}: ჯერ არ მიგიღწევია'],
  ['Start Chapter {0} again from its beginning?', 'დავიწყოთ თავი {0} თავიდან?'],
  [
    'Go back to the start of Chapter {0}? Your place in Chapter {1} will be lost.',
    'დავბრუნდეთ დასაწყისში (თავი {0})? შენი ადგილი (თავი {1}) დაიკარგება.',
  ],
  [
    'Go to the start of Chapter {0}? Your place in Chapter {1} will be lost.',
    'გადავიდეთ დასაწყისში (თავი {0})? შენი ადგილი (თავი {1}) დაიკარგება.',
  ],
  ['Your journey: {0}', 'შენი გზა: {0}'],
  [
    'Choose line {0} (press 1, 2 or 3, or click):',
    'აირჩიე სტრიქონი {0} (დააჭირე 1-ს, 2-ს ან 3-ს, ან დააწკაპუნე):',
  ],
  ['({0} earlier lines not shown)', '(ადრინდელი {0} ჩანაწერი არ ჩანს)'],
  [
    '{0}   Chapter {1} of {2}   {3}      Q or Esc to close',
    '{0}   თავი {1} / {2}   {3}      Q ან Esc — დახურვა',
  ],
  // a controller or a touch screen names other buttons in the same lines
  ['Choose line {0} (tap a line):', 'აირჩიე სტრიქონი {0} (შეეხე სტრიქონს):'],
  ['Choose line {0} (press {1}, or click):', 'აირჩიე სტრიქონი {0} (დააჭირე {1}, ან დააწკაპუნე):'],
  ['{0}   Chapter {1} of {2}   {3}      {4}', '{0}   თავი {1} / {2}   {3}      {4}'],
  ['Restart {0} from the beginning? Y / N', 'დავიწყოთ თავიდან: {0}? Y / N'],
  ['Restart {0} from the beginning? {1}', 'დავიწყოთ თავიდან: {0}? {1}'],
  ['Speak with {0}', 'საუბარი: {0}'],
  // the Saves screen: when a backup was made ("today 14:05", "Dec 14 21:30"), and where an export went
  ['today {0}', 'დღეს {0}'],
  ['Jan {0} {1}', '{0} იან. {1}'],
  ['Feb {0} {1}', '{0} თებ. {1}'],
  ['Mar {0} {1}', '{0} მარ. {1}'],
  ['Apr {0} {1}', '{0} აპრ. {1}'],
  ['May {0} {1}', '{0} მაი. {1}'],
  ['Jun {0} {1}', '{0} ივნ. {1}'],
  ['Jul {0} {1}', '{0} ივლ. {1}'],
  ['Aug {0} {1}', '{0} აგვ. {1}'],
  ['Sep {0} {1}', '{0} სექ. {1}'],
  ['Oct {0} {1}', '{0} ოქტ. {1}'],
  ['Nov {0} {1}', '{0} ნოე. {1}'],
  ['Dec {0} {1}', '{0} დეკ. {1}'],
  ['Saved to {0} in your downloads.', 'შენახულია ჩამოტვირთვებში: {0}.'],
  ['Optional: {0}', 'სურვილისამებრ: {0}'],

  // ---------- mini-games ----------
  ['You: {0}     {1}: {2}', 'შენ: {0}     {1}: {2}'],
  ['Taken: {0} / {1}', 'მონადირებული: {0} / {1}'],
  ['You took {0}.', 'მოინადირე {0}.'],
  ['{0} s', '{0} წმ'],

  // ---------- Chapter 1 ----------
  ['Spared {0}. Sparing pays later.', 'შეიწყალე {0}. შეწყალება მერე გადაგიხდის.'],
  ['Cut down {0}, {1} (+{2})', 'მოკალი {0}, {1} (+{2})'],
  [
    'You took {0}, he took {1}. "Well," he says to his drivers, "pay the man."',
    'შენ — {0}, მას — {1}. „აბა, — ეუბნება თავის მექარავნეებს, — გადაუხადეთ ამ კაცს“.',
  ],
  [
    'He took {0}, you {1}. "The desert is my country," he says, kindly enough.',
    'მას — {0}, შენ — {1}. „უდაბნო ჩემი ქვეყანაა“, — გეუბნება ალერსიანად.',
  ],
  [
    'Beat the caravan master at the bow, and he paid the wager. (+{0})',
    'მშვილდოსნობაში აჯობე ქარავნის უფროსს და ნიძლავი გადაგიხადა. (+{0})',
  ],
  [
    'The Leopard you spared, now a herdsman, rode with you to the pass. Sparing paid. (+{0})',
    'შეწყალებული ჯიქი, ახლა უკვე მწყემსი, უღელტეხილამდე გამოგყვა. შეწყალებამ გადაგიხადა. (+{0})',
  ],
  [
    'The captain of the pass you spared, now a harbour watchman, set you on the right road. Sparing paid. (+{0})',
    'უღელტეხილის შეწყალებულმა მეთაურმა, ახლა ნავსადგურის დარაჯმა, სწორ გზაზე დაგაყენა. შეწყალებამ გადაგიხადა. (+{0})',
  ],
  [
    "Beat the port champion in the square, with wooden blades. The crowd's wagers came to you. (+{0})",
    'მოედანზე, ხის ხმლებით, აჯობე ნავსადგურის ფალავანს. ხალხის ნიძლავი შენ გერგო. (+{0})',
  ],

  // ---------- Chapter 3's errands ----------
  [
    "Won back a robbed merchant's silk from the bandits in the hills, and took the tenth he offered. (+{0})",
    'გაძარცვულ ვაჭარს მთის ავაზაკებს წართმეული აბრეშუმი დაუბრუნე და შემოთავაზებული მეათედი აიღე. (+{0})',
  ],
  [
    "Won back a robbed merchant's silk from the bandits in the hills, and would take none of it. He gave you his seal. (+{0})",
    'გაძარცვულ ვაჭარს მთის ავაზაკებს წართმეული აბრეშუმი დაუბრუნე და არაფერი გამოართვი. თავისი ბეჭედი გაჩუქა. (+{0})',
  ],
  [
    'Cut down a horse thief in the reeds at the border, and took his purse. (+{0})',
    'საზღვრის ლერწმიანში ცხენის ქურდი მოკალი და ქისა წაართვი. (+{0})',
  ],
  [
    "Brought a young soldier's stolen mare home to the border camp. He gave you his mother's crane feather. (+{0})",
    'ახალგაზრდა მეომარს მოპარული ფაშატი საზღვრის ბანაკში დაუბრუნე. დედამისის წეროს ბუმბული გაჩუქა. (+{0})',
  ],
  [
    "Helped a court poet finish his shairi on the king's hunt. (+{0} max health)",
    'კარის მელექსეს მეფის ნადირობაზე შაირის დასრულებაში დაეხმარე. (+{0} სიცოცხლე)',
  ],

  // ---------- Chapter 4 ----------
  [
    'You took {0}, Tariel {1}. "You shoot like a man with a reason to live," he says.',
    'შენ — {0}, ტარიელს — {1}. „ისე ისვრი, როგორც კაცი, ვისაც საცოცხლო მიზეზი აქვს“, — გეუბნება.',
  ],
  [
    'You took {0} each. Tariel almost smiles.',
    'ორივემ {0}-{0} მოინადირეთ. ტარიელს კინაღამ ღიმილი მოერია.',
  ],
  [
    'Tariel took {0}, you {1}. For a moment he forgets his grief.',
    'ტარიელს — {0}, შენ — {1}. ერთი წამით დარდი დაავიწყდა.',
  ],
  [
    'Hunted with Tariel below the caves: you took {0}, he took {1}.',
    'ქვაბების ქვემოთ ტარიელთან ერთად ინადირე: შენ — {0}, მას — {1}.',
  ],
  [
    'It fell, and blood flowed from it. {0} He dismounted, clipped its wings, and remounted calmly, not even breathing hard.',
    'ჩამოვარდა და სისხლი სდიოდა. {0} ჩამოხტა, ფრთები შეაკვეცა და დინჯად შეჯდა ცხენზე, სუნთქვაც არ აჩქარებია.',
  ],
  [
    "Shot the eagle above Pridon's ring hunt ({0}).",
    'ფრიდონის ალყით ნადირობისას არწივი ჩამოაგდე ({0}).',
  ],
  ['{0} arrows.', '{0} ისარი.'],
  ['{0} arrows', '{0} ისრით'],
  [
    'You took {0}, the archers {1}. They lower their bows to you. (+10 max health)',
    'შენ — {0}, მშვილდოსნებს — {1}. მშვილდებს დაგიხრიან. (+10 სიცოცხლე)',
  ],
  [
    'The archers took {0}, you {1}. "The stranger is good," they allow.',
    'მშვილდოსნებს — {0}, შენ — {1}. „უცხო კარგი მსროლელია“, — აღიარებენ.',
  ],
  [
    "Outshot Pridon's archers, {0} to {1}. (+10 max health)",
    'ფრიდონის მშვილდოსნებს აჯობე, {0} — {1}. (+10 სიცოცხლე)',
  ],
  [
    "Shot against Pridon's archers: {0} to their {1}.",
    'ფრიდონის მშვილდოსნებს შეეჯიბრე: შენ — {0}, მათ — {1}.',
  ],
  [
    'Received from Pridon four trusted slaves, armour, sixty pounds of gold and a peerless stallion. (+{0})',
    'ფრიდონისგან მიიღე ოთხი სანდო მონა, აბჯარი, სამოცი ლიტრა ოქრო და უებრო ულაყი. (+{0})',
  ],
  ['Search for any sign of Tariel ({0}/3)', 'ეძებე ტარიელის კვალი ({0}/3)'],

  // ---------- Chapter 5 ----------
  [
    "Laid out the caravan's wares in Gulansharo; set aside the {0} for the king.",
    'გულანშაროში ქარავნის საქონელი გაშალე; მეფისთვის {0} გადადე.',
  ],
  [
    'Killed the Chachnagir in his chamber, sword to mace. {0} sentr{1} saw you on the way{2}.',
    'ჭაჭნაგირი მის სადგომში მოკალი, ხმლით ლახტის წინააღმდეგ. გზაში გუშაგებმა {0}-ჯერ შეგნიშნეს{2}.',
  ],
  ['; you spared {0}', '; {0} შეიწყალე'],
  [
    "Beat the tilt-yard champion of Gulansharo with a stick, in a merchant's coat, and took the tilt-yard's purse. (+{0})",
    'ვაჭრის ქაბაში გამოწყობილმა, ჯოხით აჯობე გულანშაროს ასპარეზის ფალავანს და ასპარეზის ქისა წაიღე. (+{0})',
  ],
  [
    "Kept the caravan's silk stall in the bazaar of Gulansharo, and haggled like a merchant born. (+{0})",
    'გულანშაროს ბაზარში ქარავნის აბრეშუმის დახლს ჩაუდექი და დაბადებული ვაჭარივით ივაჭრე. (+{0})',
  ],
  [
    'Sold the last bolt of red silk to the palace. (+{0})',
    'წითელი აბრეშუმის უკანასკნელი თოფი სასახლეს მიჰყიდე. (+{0})',
  ],
  [
    'Found the three bales the sea took from the harbour of Gulansharo, and brought them back. (+{0})',
    'იპოვე სამი ფუთი, რომელიც ზღვამ გულანშაროს ნავსადგურს წაართვა, და უკან მიიტანე. (+{0})',
  ],
  ['{0} of {1} found.', 'ნაპოვნია: {0} / {1}.'],
  [
    "Out-loaded the head porter on the quay of Gulansharo, and won the harbourmaster's wager. (+{0})",
    'გულანშაროს ნავმისადგომზე მეკისრეთა უფროსს ზიდვაში აჯობე და ნავსადგურის უფროსის ნიძლავი მოიგე. (+{0})',
  ],
  [
    'Caught a boy who stole a string of pearls on the roofs of Gulansharo, and gave him to the watch; the pearl-seller paid a reward. (+{0})',
    'გულანშაროს სახურავებზე დაიჭირე ბიჭი, რომელმაც მარგალიტის მძივი მოიპარა, და მცველებს ჩააბარე; მარგალიტით მოვაჭრემ ჯილდო გადაგიხადა. (+{0})',
  ],

  // ---------- Chapter 6 ----------
  [
    'Killed a lion of the reedy thickets, as you killed every one you met. (+{0})',
    'ლერწმიანის ლომი მოკალი, როგორც ყოველი, ვინც კი შეგხვედრია. (+{0})',
  ],
  [
    "Opened the devis' forty treasuries with Tariel, and took three suits of armour that nothing can dent: one each, and one for Pridon. (The devis' sword, hauberk and helmet; +{0})",
    'ტარიელთან ერთად დევების ორმოცი საჭურჭლე გახსენი და აიღე სამი აბჯარი, რომელსაც ვერაფერი დაჭრის: თითო თქვენთვის და ერთიც ფრიდონისთვის. (დევების ხმალი, ჯაჭვი და ჩაჩქანი; +{0})',
  ],
  [
    "Drive Pridon's horses into the glen to the north ({0} of {1}). Get behind them: they run from you. Tariel will help. Shift to gallop.",
    'ფრიდონის ცხენები ჩრდილოეთით, ხევში შერეკე ({0} / {1}). უკნიდან მოუარე: შენგან გარბიან. ტარიელი მოგეშველება. Shift — ჭენება.',
  ],
  [
    "Drove off Pridon's herd with Tariel, for a joke ({0} of {1} into the glen).",
    'სახუმროდ ტარიელთან ერთად ფრიდონის რემა გარეკე (ხევში {0} / {1}).',
  ],
  ['Scouted {0} of {1}.', 'დაზვერილია {0} / {1}.'],
  [
    'I have been round the walls. They nearly had me {0}, but they do not know we are here. The west gate is shut, and the watch on it is careless.',
    'ზღუდეს შემოვუარე. {0} კინაღამ დამიჭირეს, მაგრამ არ იციან, რომ აქა ვართ. დასავლეთის კარი დაკეტილია, მისი გუშაგები კი უდარდელნი არიან.',
  ],
  ['{0} times', '{0}-ჯერ'],
  ['Drive the herd north into the glen ({0}/{1})', 'შერეკე რემა ჩრდილოეთით, ხევში ({0}/{1})'],
  ['Scout the walls unseen ({0}/{1})', 'შეუმჩნევლად დაზვერე ზღუდე ({0}/{1})'],

  // ---------- Chapter 7 ----------
  [
    'Raced Pridon and Tariel along the shore. {0} won.',
    'ზღვის პირას ცხენით შეეჯიბრე ფრიდონსა და ტარიელს. {0:erg} გაიმარჯვა.',
  ],
  [
    'Begged Tariel not to make you break faith with Rostevan. He would not be refused. {0}',
    'ტარიელს ევედრე, როსტევანის ორგულად ნუ მაქცევო. უარს არ დაგიჯერა. {0}',
  ],
  [
    'You took {0}, Tariel {1}. "Asmat will have plenty to smoke," he says.',
    'შენ — {0}, ტარიელს — {1}. „ასმათს შესაბოლი ბევრი ექნება“, — ამბობს ის.',
  ],
  [
    'You took {0} each. "Even again," says Tariel. "As it should be."',
    'ორივემ {0}-{0} მოინადირეთ. „ისევ თანაბრად, — ამბობს ტარიელი, — ასეც უნდა იყოს“.',
  ],
  [
    'Tariel took {0}, you {1}. "A bridegroom\'s eye," says Pridon. "He sees nothing but her."',
    'ტარიელს — {0}, შენ — {1}. „სასიძოს თვალი, — ამბობს ფრიდონი, — მის მეტს ვერაფერს ხედავს“.',
  ],
  [
    'Hunted on the road with Tariel and Pridon: you took {0}, Tariel took {1}.',
    'გზაზე ტარიელთან და ფრიდონთან ერთად ინადირე: შენ — {0}, ტარიელს — {1}.',
  ],
  [
    "Took the hill fort with Tariel and Pridon, and killed its lord, who disputed Tariel's rule. {0} (+10 max health)",
    'ტარიელთან და ფრიდონთან ერთად მთის ციხე აიღე და მოკალი მისი პატრონი, ტარიელის მეფობას რომ ეცილებოდა. {0} (+10 სიცოცხლე)',
  ],

  // ---------- catch-alls: lists, labels, grades, ledger lines (last, so the specific ones win) ----------
  ['◆ {0}', '◆ {0}'],
  ['• {0}', '• {0}'],
  ['{0} II', '{0} II'],
  ['{0} I', '{0} I'],
  ['{0}  ·  {1}', '{0}  ·  {1}'],
  ['{0}: {1}', '{0}: {1}'],
  ['{0}, {1}', '{0}, {1}'],
  // a chapter named by its number alone (a save backup's label when no title is known): after every other "Chapter"
  ['Chapter {0}', 'თავი {0}'],
];

/* Pieces that only ever appear inside the strings above: lowercased names, words cut from a longer name. */
export const WORDS = {
  HIGH: 'ზემოთ',
  LOW: 'ქვემოთ',
  high: 'ზემოდან',
  low: 'ქვემოდან',
  on: 'ჩართულია',
  off: 'გამორთულია',
  sword: 'ხმალი',
  armour: 'აბჯარი',
  helmet: 'ჩაჩქანი',
  sabre: 'შენი ხმალი',
  coat: 'შენი ქაბა',
  headgear: 'შენი თავსაბურავი',
  hide: 'ტყავი',
  steel: 'ფოლადი',
  silk: 'აბრეშუმი',
  pearl: 'მარგალიტი',
  worn: 'გაცვია',
  owned: 'შენია',
  finest: 'საუკეთესოა',
  '(none)': '(არაფერი)',
  '(no charm)': '(ავგაროზის გარეშე)',
  'pearls and rubies': 'მარგალიტი და ლალი',
  silks: 'აბრეშუმი',
  once: 'ერთხელ',
  'one arrow': 'ერთი ისრით',
  lion: 'ლომი',
  panther: 'ვეფხი',
  "Avtandil's oath ledger:": 'ავთანდილის ფიცთა დავთარი:',
  "Tariel's oath ledger:": 'ტარიელის ფიცთა დავთარი:',
};
