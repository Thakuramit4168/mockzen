import type { ExamId, Passage } from "../types";
import { type Draft, fixed, mcq, type Rng } from "./kit";

/** In every bank below the correct option is written first and shuffled at build time. */
type Item = [prompt: string, options: string[], solution: string];

const rc = (rng: Rng, text: string, items: Item[]): Draft[] => {
  const passage: Passage = { directions: "Read the passage and answer the questions that follow.", text };
  return items.map(([q, o, s]) => mcq(rng, "Reading comprehension", q, o, s, passage));
};
const cloze = (rng: Rng, text: string, items: [string[], string][]): Draft[] => {
  const passage: Passage = { directions: "In the passage, some words are missing. Choose the word that best fits each numbered blank.", text };
  return items.map(([o, s], i) => mcq(rng, "Cloze test", `Which word fits blank (${i + 1})?`, o, s, passage));
};
/** "part / part / part / part", index of the faulty part (4 = no error) */
const errors = (items: [string, number, string][]): Draft[] =>
  items.map(([line, i, s]) => {
    const parts = line.split(" / ");
    return fixed("Error spotting", `Find the part of the sentence that has an error. If there is none, choose "No error".\n${line}`, [...parts, "No error"], i, s);
  });
const singles = (rng: Rng, topic: string, lead: string, items: Item[]): Draft[] =>
  items.map(([q, o, s]) => mcq(rng, topic, `${lead}\n${q}`, o, s));
/** Sentences in their correct order; they are relabelled A to E for display. */
const jumble = (rng: Rng, sentences: string[]): Draft[] => {
  let order = rng.shuffle([0, 1, 2, 3, 4]);
  while (order.every((x, i) => x === i)) order = rng.shuffle(order);
  const label = (i: number) => "ABCDE"[order.indexOf(i)];
  const passage: Passage = {
    directions: "Rearrange the sentences to form a meaningful paragraph, then answer the questions.",
    points: order.map((x, i) => `(${"ABCDE"[i]}) ${sentences[x]}`),
  };
  const right = [0, 1, 2, 3, 4].map(label).join("");
  return ["first", "second", "third", "fourth", "fifth"].map((w, i) =>
    fixed("Para jumble", `Which sentence should come ${w} after rearrangement?`, ["A", "B", "C", "D", "E"], order.indexOf(i), `Correct order: ${right}.`, passage),
  );
};

const FILL = "Choose the word that best completes the sentence.";
const DOUBLE = "Choose the pair of words that best completes the sentence.";
const PHRASE = "Choose the option that should replace the phrase in brackets to make the sentence correct.";
const USAGE = "In which sentence is the given word used correctly?";

function poPrelims(rng: Rng): Draft[] {
  return [
    ...rc(rng,
      "When the first cash machines appeared, many expected the bank teller to vanish within a decade. The opposite happened. Because each branch needed fewer people to count notes, it became cheaper to open branches, and banks opened more of them. Tellers were still needed, but their work changed: they spent less time on cash and more time explaining products, solving problems and building relationships.\n\nThe lesson is often repeated in debates about newer technology, but it is only half the story. The number of tellers held up for as long as branches kept multiplying. Once customers moved to mobile banking, the branch itself lost its pull, and teller jobs began to shrink. A machine that did part of the job had left the job alive; a technology that removed the reason to visit did not.\n\nFor anyone planning a career in banking, the distinction matters. Tasks that can be written down as fixed steps are easy to hand to a machine. Judging whether a small business deserves credit, calming a worried pensioner, or spotting that a transaction does not feel right are harder to reduce to rules. The safest skills are not the ones no machine can touch today, but the ones that remain useful when the task around them changes.",
      [
        ["What was the immediate effect of cash machines on bank branches?", ["It became cheaper to run a branch, so more were opened", "Most branches closed within a decade", "Branches stopped employing tellers", "Branches moved to rural areas", "Branches began charging for cash"], "Paragraph 1: each branch needed fewer people, so opening branches became cheaper."],
        ["Why does the author call the popular lesson 'only half the story'?", ["Teller jobs did decline once mobile banking reduced branch visits", "Cash machines were never widely used", "Tellers refused to learn new skills", "Banks hid the real number of tellers", "Newer technology is less reliable"], "Paragraph 2 explains the later decline."],
        ["According to the passage, which kind of task is easiest to automate?", ["One that can be written as fixed steps", "One that needs empathy", "One that involves credit judgement", "One that is done in person", "One that is rarely performed"], "Stated in paragraph 3."],
        ["What is the main idea of the passage?", ["Automating part of a job differs from removing the need for it", "Mobile banking is harmful to customers", "Cash machines were a failed experiment", "Banking is no longer a good career", "Machines will soon judge credit better than people"], "The contrast between cash machines and mobile banking carries the argument."],
        ["Which statement is NOT true according to the passage?", ["Tellers' work stayed the same after cash machines arrived", "Many people expected tellers to disappear", "Branches multiplied for a time", "Mobile banking made branches less attractive", "Some banking tasks are hard to reduce to rules"], "The passage says tellers' work changed."],
        ["What does the author suggest about 'the safest skills'?", ["They stay useful even when the surrounding task changes", "They are the ones no machine can perform today", "They are purely technical", "They are taught only in branches", "They depend on handling cash"], "Final sentence of the passage."],
        ["Which word is closest in meaning to 'vanish' as used in the passage?", ["disappear", "improve", "protest", "retire", "adapt"], "To vanish is to disappear."],
        ["Which word is closest in meaning to 'pull' as used in the passage?", ["attraction", "force", "drag", "budget", "influence over staff"], "The branch lost its 'pull', meaning its attraction for customers."],
        ["Which word is opposite in meaning to 'shrink' as used in the passage?", ["expand", "shorten", "wither", "pause", "settle"], "Shrink means become smaller; its opposite is expand."],
        ["The example of the 'worried pensioner' is used to show:", ["work that cannot easily be turned into rules", "that older customers avoid technology", "that tellers are poorly trained", "why branches are expensive", "how fraud takes place"], "It is listed among tasks that are hard to reduce to rules."],
      ]),
    ...cloze(rng,
      "Financial literacy is often taught as a set of definitions, yet people rarely lose money because they (1) to recall a term. They lose it because a decision had to be made (2), under pressure, and with incomplete information. A better approach is to (3) learners in realistic situations: a loan offer that looks generous, an investment that promises (4) returns, a caller who claims to be from the bank. By making mistakes where nothing is at (5), learners develop the habit of pausing before they act, and that habit is far more (6) than any definition.",
      [
        [["fail", "refuse", "try", "want", "learn"], "'Fail to recall' fits the sense of not remembering."],
        [["quickly", "wisely", "rarely", "slowly", "jointly"], "Pressure and incomplete information suggest speed."],
        [["place", "leave", "warn", "follow", "judge"], "'Place learners in situations' is the natural collocation."],
        [["unusually high", "fairly low", "strictly fixed", "legally capped", "already taxed"], "The examples are of tempting but risky offers."],
        [["stake", "risk of", "loss", "cost", "hand"], "'At stake' is the idiom for something that could be lost."],
        [["durable", "expensive", "confusing", "formal", "fragile"], "The habit lasts longer than a memorised definition."],
      ]),
    ...errors([
      ["The committee have submitted / its final report / on digital lending / to the regulator yesterday.", 0, "A committee acting as one unit ('its') takes singular verbs, and 'yesterday' needs the simple past: 'The committee submitted'."],
      ["Neither the manager / nor the clerks / was aware of / the new procedure.", 2, "With 'neither…nor', the verb agrees with the nearer subject 'clerks': 'were aware of'."],
      ["She has been working / in this branch / since the last / five years.", 2, "A period of time takes 'for': 'for the last five years'."],
      ["Hardly had the counter opened / than the customers / began to complain / about the delay.", 1, "'Hardly' is followed by 'when', not 'than'."],
      ["The interest on the loan / is calculated / on the reducing balance / every month.", 4, "The sentence is correct."],
      ["Each of the applicants / were asked / to bring / two photographs.", 1, "'Each' is singular: 'was asked'."],
    ]),
    ...jumble(rng, [
      "In 2016 a small dairy cooperative in the district decided to pay its members only through bank accounts.",
      "At first, many of these members were unhappy, because the nearest branch was twelve kilometres away.",
      "The cooperative responded by persuading a local shopkeeper to work as a banking correspondent.",
      "With this service at their doorstep, villagers began to withdraw only what they needed and leave the rest.",
      "Within two years, those small balances had grown large enough for several families to qualify for loans.",
    ]),
    ...singles(rng, "Double fillers", DOUBLE, [
      ["The bank ______ its lending rates after the regulator ______ a cut in the policy rate.", ["lowered, announced", "raised, denied", "borrowed, declared", "hid, ordered", "doubled, wrote"], "A cut in the policy rate leads to lower lending rates."],
      ["Although the scheme was ______ with great publicity, its actual ______ on small farmers was limited.", ["launched, impact", "closed, effort", "hidden, benefit", "offered, reason", "written, demand"], "'Launched with publicity' and 'impact on' collocate."],
      ["The auditor's remarks were so ______ that nobody could ______ what had gone wrong.", ["vague, determine", "clear, forget", "short, repeat", "polite, regret", "detailed, doubt"], "Vague remarks prevent people from determining the cause."],
      ["Customers are advised not to ______ their PIN with anyone, ______ if the caller claims to be a bank official.", ["share, even", "keep, except", "change, only", "write, unless", "enter, as"], "'Share with' and 'even if' complete the warning."],
    ]),
    ...singles(rng, "Word usage", USAGE, [
      ["FRAGILE", ["The peace between the two groups remained fragile.", "He was fragile to finish the work by noon.", "The rate was fragile by two per cent.", "She fragile the parcel with care.", "They walked fragile across the bridge."], "Fragile is an adjective meaning easily broken."],
      ["COMPLY", ["Every branch must comply with the new norms.", "The manager complied the file on the desk.", "They complied to their houses early.", "Her comply was received on time.", "The complied weather delayed the flight."], "'Comply with' is the correct use of the verb."],
      ["SCARCE", ["Clean water becomes scarce in the summer months.", "The scarce ran across the road.", "He scarce the child with a loud noise.", "The hall was scarce with people.", "She spoke in a scarce of anger."], "Scarce means available only in small quantities."],
      ["YIELD", ["The bonds yield seven per cent a year.", "He yielded the wall with paint.", "The meeting was yield by the chairman.", "She felt very yield after the journey.", "They bought a yield of new shoes."], "To yield is to produce a return."],
    ]),
    ...singles(rng, "Phrase replacement", PHRASE, [
      ["The officer asked me [where did I live] at present.", ["where I lived", "where do I live", "where I had live", "that where I lived", "where was I living"], "Indirect questions use statement order."],
      ["If I [would have known] about the deadline, I would have applied.", ["had known", "have known", "would know", "was knowing", "did knew"], "Third conditional: 'If I had known … I would have applied'."],
      ["He is [one of the best candidate] we have interviewed.", ["one of the best candidates", "one of best candidate", "the one of best candidates", "one from the best candidate", "one of the better candidate"], "'One of the' is followed by a plural noun."],
      ["The new system is [more superior than] the old one.", ["superior to", "superior than", "more superior to", "most superior than", "superior from"], "'Superior' takes 'to' and is not used with 'more'."],
      ["She insisted [to pay] the entire bill herself.", ["on paying", "for paying", "in paying", "at paying", "upon to pay"], "'Insist on' + -ing form."],
    ]),
  ];
}

function clerkPrelims(rng: Rng): Draft[] {
  return [
    ...rc(rng,
      "Meera had run her tailoring shop for eleven years without ever writing down what she earned. She knew, roughly, that festival months were good and that July was poor. When she asked for a loan to buy two more machines, the officer did not refuse. He gave her a notebook instead and asked her to come back in three months.\n\nShe was annoyed at first. But by the second week the notebook had begun to surprise her. The wedding blouses she was proud of took so long that they barely paid for the thread. School uniforms, which she thought dull, brought in more than half her profit. She raised the price of the blouses, took an order from a second school, and by the third month had saved enough to buy one machine without borrowing.\n\nWhen she returned to the bank, the officer looked at the notebook and approved the loan for the second machine the same day. \"Now we both know what we are lending to,\" he said.",
      [
        ["Why did the officer give Meera a notebook?", ["So that she would record her earnings", "Because he had refused her loan", "As a gift for the festival", "To design new blouses", "To list her customers' names"], "She had never written down what she earned."],
        ["What did Meera learn about the wedding blouses?", ["They took too much time to be profitable", "They were her best-selling product", "They used the cheapest thread", "They were disliked by customers", "They were easier than uniforms"], "They 'barely paid for the thread' because of the time they took."],
        ["Which work brought in more than half of her profit?", ["School uniforms", "Wedding blouses", "Festival clothes", "Repairs", "Curtains"], "Stated in paragraph 2."],
        ["What did Meera do after studying her records?", ["She raised the price of blouses and took another school order", "She stopped making uniforms", "She closed the shop in July", "She sold a machine", "She changed her bank"], "Stated in paragraph 2."],
        ["What did the officer mean by 'Now we both know what we are lending to'?", ["The records made the business clear to both of them", "The bank had bought the shop", "He had met her customers", "The loan amount had been reduced", "She had repaid an earlier loan"], "The notebook gave both of them a true picture of the business."],
        ["Which title suits the passage best?", ["The Notebook That Changed a Business", "How to Stitch a Blouse", "A Loan Refused", "The Dull School Uniform", "Festivals of July"], "The notebook drives the whole story."],
        ["Which word is closest in meaning to 'annoyed'?", ["irritated", "delighted", "confused", "frightened", "tired"], "Annoyed means irritated."],
        ["Which word is opposite in meaning to 'dull' as used in the passage?", ["interesting", "boring", "plain", "slow", "cheap"], "Dull here means uninteresting."],
      ]),
    ...cloze(rng,
      "Rainwater harvesting is one of the simplest ways to deal with water (1). Rain that falls on a roof is (2) through pipes into a tank, where it can be stored for later (3). The system costs little to (4) and needs only occasional cleaning. In cities where groundwater is falling every year, extra water can also be allowed to (5) into the soil. Many towns now make such systems (6) for new buildings.",
      [
        [["shortage", "colour", "price", "sport", "taste"], "Harvesting addresses a lack of water."],
        [["carried", "burnt", "spoken", "sold", "painted"], "Water is carried through pipes."],
        [["use", "loss", "sale", "fear", "delay"], "Stored for later use."],
        [["install", "invite", "forget", "refuse", "follow"], "A system is installed."],
        [["seep", "climb", "shine", "speak", "burn"], "Water seeps into soil."],
        [["compulsory", "dangerous", "invisible", "expensive", "secret"], "Towns 'make' systems compulsory by rule."],
      ]),
    ...errors([
      ["The list of selected candidates / have been displayed / on the notice board / of the office.", 1, "The subject is 'list', which is singular: 'has been displayed'."],
      ["He is senior / than me / by three years / in this department.", 1, "'Senior' takes 'to': 'senior to me'."],
      ["I look forward / to meet you / at the conference / next week.", 1, "'Look forward to' is followed by the -ing form: 'to meeting you'."],
      ["The train had left / before we / reached / the station.", 4, "The sentence is correct."],
      ["My brother and me / were invited / to the opening / of the new branch.", 0, "The subject form is needed: 'My brother and I'."],
      ["She gave me / many useful advices / about preparing / for the interview.", 1, "'Advice' is uncountable: 'much useful advice'."],
    ]),
    ...jumble(rng, [
      "Ravi's grandfather planted a mango sapling on the day Ravi was born.",
      "For the first few years, the boy and the sapling grew at almost the same pace.",
      "Then the tree raced ahead, and by the time he was ten it was taller than the house.",
      "That summer it gave its first fruit, and the whole street was invited to share it.",
      "Ravi has lived in three cities since, but he still goes home every May for that harvest.",
    ]),
    ...singles(rng, "Fillers", FILL, [
      ["Please ______ the form carefully before you sign it.", ["read", "reach", "raise", "rest", "rent"], "You read a form before signing."],
      ["The meeting was ______ because the chairperson was unwell.", ["postponed", "purchased", "polished", "promised", "protected"], "Postponed means moved to a later time."],
      ["He apologised ______ the mistake in the statement.", ["for", "of", "with", "to", "from"], "One apologises for a mistake."],
      ["The branch was so crowded that we could ______ move.", ["hardly", "quickly", "nearly", "gladly", "clearly"], "'Hardly' means almost not."],
      ["Unless you ______ on time, your application will not be accepted.", ["apply", "applied", "will apply", "had applied", "applying"], "'Unless' takes the simple present for a future condition."],
    ]),
  ];
}

function poMains(rng: Rng): Draft[] {
  return [
    ...rc(rng,
      "Central banks do not control most of the interest rates that matter to households. They set one short-term rate and rely on it to travel: through money markets to banks, and through banks to borrowers and depositors. Economists call this journey transmission, and it is seldom smooth.\n\nWhen the policy rate falls, a bank's older deposits continue to earn the rates at which they were contracted. Until those deposits mature, the bank's cost of funds barely moves, and it has little incentive to cut lending rates at once. Competition may force its hand, but where a few lenders dominate, competition is weak. The asymmetry is familiar to borrowers: increases seem to arrive within weeks, while reductions take months.\n\nLinking new loans to an external benchmark was meant to address this. A bank whose loan rates follow a published benchmark cannot quietly delay a cut. Transmission to borrowers has improved as a result, but the reform has moved the difficulty rather than removed it. If loans reprice every quarter while deposits reprice only at maturity, a falling-rate cycle squeezes the bank's margin. A prudent lender will respond by widening the spread on new loans, or by lending less to those it regards as marginal, who are often the borrowers the rate cut was intended to help.\n\nNone of this makes monetary policy futile. It does suggest that the size of a rate cut is a poor guide to its effect, and that the structure of bank balance sheets deserves as much attention as the announcement itself.",
      [
        ["What does the author mean by 'transmission'?", ["The passage of a policy rate change to the rates people actually face", "The announcement of a policy decision", "The transfer of deposits between banks", "The publication of a benchmark", "The movement of borrowers to new lenders"], "Defined in paragraph 1."],
        ["Why might a bank delay cutting its lending rates after a policy cut?", ["Its existing deposits still carry the older, higher rates", "It is legally barred from cutting rates", "Its borrowers prefer stable rates", "The policy rate applies only to deposits", "It must first repay the central bank"], "Paragraph 2: the cost of funds barely moves until deposits mature."],
        ["What 'asymmetry' does the author describe?", ["Rate increases reach borrowers faster than reductions", "Large banks pay less tax than small ones", "Deposits grow faster than loans", "New borrowers pay less than old ones", "Benchmarks rise but never fall"], "Stated at the end of paragraph 2."],
        ["According to the author, external benchmark linking has:", ["improved transmission but shifted the problem to bank margins", "failed to affect lending rates", "removed the need for monetary policy", "raised the cost of deposits permanently", "ended competition among lenders"], "Paragraph 3: it 'moved the difficulty rather than removed it'."],
        ["Who may be hurt when a prudent lender protects its margin?", ["Marginal borrowers", "Long-term depositors", "The central bank", "Large corporations", "Government bondholders"], "Paragraph 3: lending less to marginal borrowers."],
        ["Which inference is best supported by the passage?", ["Two equal rate cuts can have different effects depending on bank balance sheets", "Rate cuts always harm small borrowers", "Banks should stop accepting fixed deposits", "Policy rates should be set by commercial banks", "Benchmarks should be kept secret"], "The conclusion says the size of the cut is a poor guide to its effect."],
        ["Which word is closest in meaning to 'futile'?", ["pointless", "harmful", "delicate", "costly", "outdated"], "Futile means having no useful result."],
        ["Which word is closest in meaning to 'prudent'?", ["cautious", "generous", "reckless", "profitable", "obscure"], "Prudent means careful and sensible."],
        ["The tone of the passage is best described as:", ["analytical", "sarcastic", "nostalgic", "alarmist", "celebratory"], "The author weighs causes and effects without strong emotion."],
      ]),
    ...rc(rng,
      "Cities that build metro lines often justify them by the number of cars they will take off the road. The evidence is less flattering. Many early metro passengers are former bus riders, and the road space freed by the drivers who do switch is soon filled by others who had been put off by congestion. Traffic, in other words, tends to return.\n\nThis is not an argument against metros. A line that carries forty thousand people an hour has enlarged the city's capacity to move, even if the road above it looks the same. It has given a nurse on a night shift or a student without a licence a journey that did not exist before. These benefits are harder to photograph than an empty flyover, and so they are seldom promised in advance.\n\nPlanners would do better to say plainly what a metro can do. If a city wants fewer cars, it must also price parking, protect footpaths and keep buses running to the stations. A metro makes such measures politically possible, because it offers an alternative. It does not make them unnecessary.",
      [
        ["Why does traffic tend to return after a metro opens?", ["Freed road space attracts new drivers", "Metros break down frequently", "Buses are withdrawn from service", "Metro fares rise each year", "Stations are built on main roads"], "Paragraph 1 explains that others fill the space."],
        ["Who are many of the early metro passengers?", ["People who earlier travelled by bus", "People who sold their cars", "Tourists", "Night-shift workers only", "City planners"], "Stated in paragraph 1."],
        ["The nurse and the student are mentioned to illustrate:", ["people who gain journeys they could not make before", "people who oppose metro projects", "the high cost of tickets", "people who cause congestion", "the need for more parking"], "Paragraph 2 shows new access as the real benefit."],
        ["According to the author, why are the real benefits 'seldom promised in advance'?", ["They are less visible than an empty road", "They are illegal to advertise", "They depend on foreign funding", "They are too small to matter", "They appear only after decades"], "They are 'harder to photograph'."],
        ["Which measure does the author NOT mention for reducing cars?", ["Raising fuel taxes", "Pricing parking", "Protecting footpaths", "Running buses to stations", "Offering an alternative through the metro"], "Fuel taxes are not mentioned."],
        ["What is the author's overall position?", ["Metros are worthwhile but must be paired with other measures", "Metros are a waste of public money", "Metros alone will end congestion", "Buses should be replaced by metros", "Cities should build more flyovers"], "The final paragraph makes this point."],
        ["Which phrase could replace 'put off' as used in the passage?", ["discouraged", "delayed", "removed", "undressed", "extinguished"], "Drivers had been discouraged by congestion."],
        ["Which word is opposite in meaning to 'plainly' as used in the passage?", ["evasively", "openly", "simply", "honestly", "directly"], "Plainly means clearly and openly; evasively is its opposite."],
      ]),
    ...cloze(rng,
      "A credit score is a prediction, not a (1). It summarises how borrowers with similar records have behaved and (2) that pattern to the person in front of the lender. For someone with a long history, the estimate is usually (3). For a first-time borrower it may rest on almost nothing, and a blank record is easily (4) for a bad one. Lenders have tried to fill the gap with alternative data such as utility payments. The approach has (5), but it also raises questions of consent, since people may not realise that an ordinary bill has become (6) of their character.",
      [
        [["verdict", "number", "document", "discount", "contract"], "The contrast is between predicting and passing final judgement."],
        [["extends", "denies", "returns", "restricts", "conceals"], "The pattern is extended to the individual."],
        [["sound", "silent", "random", "illegal", "excessive"], "A long history supports a reliable estimate."],
        [["mistaken", "exchanged", "blamed", "paid", "searched"], "'Mistaken for' fits the grammar and sense."],
        [["merit", "mercy", "gravity", "vanity", "rust"], "'Has merit' means has value."],
        [["evidence", "victim", "owner", "absence", "relief"], "The bill is being used as evidence of character."],
      ]),
    ...errors([
      ["The number of complaints / received by the ombudsman / have risen sharply / over the past two years.", 2, "'The number of' takes a singular verb: 'has risen sharply'."],
      ["Not only the bank refused / to waive the charge / but it also / imposed a further penalty.", 0, "'Not only' at the start needs inversion: 'Not only did the bank refuse'."],
      ["Having reviewed the accounts, / several discrepancies were found / by the auditors / in the final quarter.", 1, "Dangling participle: the auditors reviewed the accounts, so they should be the subject ('the auditors found several discrepancies')."],
      ["The regulator recommended / that every lender / disclose the total cost / of a loan in writing.", 4, "Correct. 'Recommended that' takes the base form 'disclose'."],
      ["The report lays emphasis on / improving credit appraisal, / reducing costs and / to train field staff.", 3, "Parallel structure requires 'training field staff'."],
    ]),
    ...singles(rng, "Phrase replacement", PHRASE, [
      ["The board [is comprised from] nine independent directors.", ["comprises", "comprises of", "is comprising", "comprise", "is comprised with"], "'Comprise' takes a direct object without 'of'."],
      ["No sooner did the scheme open [when it was] oversubscribed.", ["than it was", "then it was", "that it was", "but it was", "as it was"], "'No sooner' pairs with 'than'."],
      ["The proposal was approved [despite of being] poorly costed.", ["despite being", "in spite being", "despite to be", "despite it is", "although of being"], "'Despite' is never followed by 'of'."],
      ["He would rather resign [than to accept] a transfer.", ["than accept", "than accepting", "then accept", "than he accept", "to accept"], "'Would rather' takes base forms on both sides."],
    ]),
    ...jumble(rng, [
      "For most of its history, insurance depended on a simple bargain: nobody could know who would suffer a loss.",
      "Because of that shared ignorance, the careful and the careless paid roughly the same premium.",
      "Sensors in cars and watches on wrists are now eroding it, one data point at a time.",
      "As insurers learn more about each customer, they can charge the safest among them far less.",
      "The unavoidable consequence is that those who most need cover may find themselves unable to afford it.",
    ]),
    ...singles(rng, "Connectors", "Choose the connector that best joins the two ideas.", [
      ["The company reported record sales. ______, its profits fell because of rising input costs.", ["However", "Therefore", "Similarly", "For instance", "In addition"], "The second sentence contrasts with the first."],
      ["______ the server was down for only ten minutes, thousands of transactions failed.", ["Although", "Because", "Unless", "So that", "In case"], "A concession: a short outage, yet a large effect."],
      ["The scheme is open to all residents, ______ they hold a valid identity document.", ["provided that", "even though", "lest", "whereas", "in spite of"], "'Provided that' introduces a condition."],
    ]),
  ];
}

function clerkMains(rng: Rng): Draft[] {
  return [
    ...rc(rng,
      "Until the middle of the last century, most villages in the hills kept their own seeds. Each family set aside the best of its harvest, and in a bad year neighbours exchanged what they had. The practice did more than save money. Because every farm selected seeds to suit its own soil, a single valley might hold dozens of varieties of the same grain.\n\nImproved seeds changed this. They gave larger harvests and helped the country escape repeated shortages, and few farmers regretted the switch. But the new varieties were bred for good soil, steady water and fertiliser. On steep, dry fields they often did worse than the old ones. By the time this became clear, many of the old seeds had disappeared.\n\nCommunity seed banks are an attempt to recover what remains. A farmer borrows a measure of seed at sowing time and returns one and a half measures after the harvest. The interest, so to speak, keeps the bank alive. Members do not reject modern seeds; most grow both. What they value is the choice. A variety that ripens early or survives a dry month is worth little in a normal year and a great deal in a difficult one.",
      [
        ["How did the old practice lead to many varieties?", ["Each farm chose seeds that suited its own soil", "The government supplied different seeds", "Neighbours refused to share seeds", "Seeds were imported from other countries", "Farmers grew only one crop"], "Paragraph 1."],
        ["Why did improved seeds perform poorly in the hills?", ["They were bred for good soil and steady water", "They were sold too late", "Farmers did not know how to sow them", "They were eaten by birds", "They were too expensive to store"], "Paragraph 2."],
        ["What benefit of improved seeds does the author accept?", ["They helped the country escape shortages", "They needed no fertiliser", "They preserved old varieties", "They grew best on dry slopes", "They cost nothing"], "Paragraph 2."],
        ["What does a farmer return to the community seed bank?", ["One and a half times the seed borrowed", "Exactly what was borrowed", "Twice the seed borrowed", "Money equal to the seed's price", "Half the harvest"], "Paragraph 3."],
        ["What does the author mean by 'the interest, so to speak'?", ["The extra seed returned works like interest on a loan", "Farmers are curious about seeds", "The bank charges money for loans", "Members earn a yearly income", "The bank deposits its money elsewhere"], "The extra half measure is compared to loan interest."],
        ["What do members value most, according to the passage?", ["Having a choice of seeds", "Avoiding modern seeds", "Selling seeds in cities", "Winning awards", "Growing one variety well"], "'What they value is the choice.'"],
        ["Which statement is true according to the passage?", ["Most members grow both old and modern seeds", "Members reject modern seeds", "Old seeds always give larger harvests", "Seed banks are run by the state", "Every old variety has been recovered"], "Paragraph 3."],
        ["Which word is closest in meaning to 'recover' as used in the passage?", ["regain", "heal", "cover", "discard", "measure"], "To recover what remains is to regain it."],
        ["Which word is opposite in meaning to 'steep'?", ["gentle", "sharp", "high", "rocky", "narrow"], "A gentle slope is the opposite of a steep one."],
      ]),
    ...rc(rng,
      "A queue looks like the simplest arrangement in the world, but its design affects how people feel. When a bank gives each counter its own line, customers watch the other lines and are irritated whenever a later arrival is served first. A single line feeding all the counters does not make the clerks any faster, yet complaints fall, because nobody can be overtaken.\n\nPeople also judge a wait by how it feels rather than by the clock. Ten minutes with nothing to do seems longer than fifteen spent filling in a form. A display that shows the expected waiting time helps too, even when the wait is long, since uncertainty is harder to bear than delay.",
      [
        ["Why do separate lines irritate customers?", ["Someone who came later may be served first", "They take up too much space", "Clerks work more slowly", "Forms are not provided", "They are not marked clearly"], "Paragraph 1."],
        ["What is the effect of a single line feeding all counters?", ["Fewer complaints", "Faster clerks", "Longer forms", "More counters", "Fewer customers"], "Paragraph 1."],
        ["Why does filling in a form make a wait feel shorter?", ["It keeps people occupied", "It speeds up the clerk", "It is enjoyable", "It reduces the queue", "It hides the clock"], "Time with nothing to do feels longer."],
        ["According to the passage, what is harder to bear than delay?", ["Uncertainty", "Noise", "Paperwork", "Crowds", "Rudeness"], "Final sentence."],
        ["What is the main idea of the passage?", ["The experience of waiting depends on more than its length", "Banks need more staff", "Queues should be abolished", "Customers are always impatient", "Clocks should be removed from banks"], "Both paragraphs deal with how waits feel."],
        ["Which word is closest in meaning to 'irritated'?", ["annoyed", "amused", "injured", "surprised", "informed"], "Irritated means annoyed."],
      ]),
    ...cloze(rng,
      "The habit of saving is easier to (1) than most people think. The usual mistake is to save whatever is (2) at the end of the month, because very often nothing is. Those who succeed (3) the order: they move a fixed amount on the day the salary arrives and spend the (4). The amount need not be large. What matters is that the transfer happens (5), so that no fresh decision is required each month. After a while the money is hardly (6), and the balance grows quietly in the background.",
      [
        [["form", "break", "teach", "measure", "blame"], "'Form a habit' is the collocation."],
        [["left", "earned", "stolen", "printed", "owed"], "Whatever is left at the end of the month."],
        [["reverse", "forget", "cancel", "repeat", "obey"], "They save first and spend later, reversing the order."],
        [["rest", "best", "loan", "interest", "coin"], "Spend the rest."],
        [["automatically", "secretly", "angrily", "rarely", "carelessly"], "No fresh decision is needed."],
        [["missed", "counted", "wasted", "trusted", "borrowed"], "They stop noticing its absence."],
      ]),
    ...errors([
      ["One of the clerk / was asked / to stay back / after office hours.", 0, "'One of the' takes a plural noun: 'One of the clerks'."],
      ["The furniture / in the waiting room / were replaced / last month.", 2, "'Furniture' is uncountable and takes a singular verb: 'was replaced'."],
      ["He did not knew / that the cheque / had already / been cleared.", 0, "'Did' is followed by the base form: 'did not know'."],
      ["The new branch is / more bigger / than the one / near the station.", 1, "Double comparative: 'bigger'."],
      ["We have been waiting / for the manager / for nearly / an hour.", 4, "The sentence is correct."],
      ["She is good / in explaining / complex rules / to customers.", 1, "'Good at': 'good at explaining'."],
    ]),
    ...jumble(rng, [
      "Paper money was first used widely in China, about a thousand years ago.",
      "Merchants there had grown tired of carrying heavy strings of metal coins over long distances.",
      "They began leaving the coins with trusted shopkeepers, who gave them written receipts.",
      "Soon these receipts were themselves being passed from hand to hand in place of the metal.",
      "Seeing how convenient this was, the government took over the business and issued notes of its own.",
    ]),
    ...singles(rng, "Fillers", FILL, [
      ["The cashier counted the notes twice to ______ that there was no mistake.", ["ensure", "insure", "assume", "endure", "injure"], "Ensure means make certain."],
      ["The two statements ______ each other, so one of them must be false.", ["contradict", "support", "explain", "repeat", "follow"], "If one must be false, they contradict."],
      ["The manager agreed ______ the proposal after some discussion.", ["to", "on with", "at", "from", "by"], "One agrees to a proposal."],
      ["By the time the police arrived, the thief ______.", ["had escaped", "has escaped", "escapes", "will escape", "is escaping"], "The earlier of two past actions takes the past perfect."],
    ]),
    ...singles(rng, "Vocabulary", "Choose the word closest in meaning to the word in capitals.", [
      ["ABUNDANT", ["plentiful", "ancient", "empty", "careless", "foreign"], "Abundant means present in large quantity."],
      ["RELUCTANT", ["unwilling", "eager", "reliable", "relaxed", "generous"], "Reluctant means unwilling."],
      ["GENUINE", ["authentic", "clever", "general", "gentle", "costly"], "Genuine means real."],
      ["CONCEAL", ["hide", "agree", "cancel", "seal off", "calculate"], "To conceal is to hide."],
    ]),
  ];
}

export function english(rng: Rng, exam: ExamId): Draft[] {
  return { "po-prelims": poPrelims, "clerk-prelims": clerkPrelims, "po-mains": poMains, "clerk-mains": clerkMains }[exam](rng);
}
