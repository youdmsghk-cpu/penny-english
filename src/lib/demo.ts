import { correctSentence } from "./correction";
import type { TalkReply, TopicKey, WordSuggestion } from "./types";

type DemoLine = {
  reply_en: string;
  reply_ko: string;
  hint_en: string;
  hint_ko: string;
  vocab?: WordSuggestion[];
};

type DemoRule = DemoLine & { match: RegExp };

const OPENERS: Record<TopicKey, DemoLine> = {
  free: {
    reply_en: "Hi Penny! 🌿 How is your day going today?",
    reply_ko: "안녕 페니! 오늘 하루는 어때요?",
    hint_en: "It's good. I'm a little tired, but my son is happy.",
    hint_ko: "좋아요. 조금 피곤하지만 아들이 행복해해요.",
    vocab: [{ word: "a little tired", meaning: "조금 피곤한" }],
  },
  opic: {
    reply_en: "Let's practice for OPIc. Tell me about your home. What is your favorite room?",
    reply_ko: "오픽 연습을 시작해요. 집에 대해 말해 주세요. 가장 좋아하는 방이 어디예요?",
    hint_en: "My favorite room is the living room, because it's my son's place.",
    hint_ko: "가장 좋아하는 방은 거실이에요. 아들 놀이터라서요.",
    vocab: [{ word: "favorite", meaning: "가장 좋아하는" }],
  },
  home: {
    reply_en: "Hi Penny! Tell me about your morning with your son and your cat.",
    reply_ko: "안녕 페니! 아들과 고양이와 보내는 아침 이야기를 들려주세요.",
    hint_en: "In the morning, I get my son ready for daycare. My cat sleeps on the sofa.",
    hint_ko: "아침에 아들을 어린이집 갈 준비시켜요. 고양이는 소파에서 자요.",
    vocab: [{ word: "get him ready", meaning: "그를 준비시키다" }],
  },
  cafe: {
    reply_en: "Let's go to a cafe together. You are the customer. What would you like to order?",
    reply_ko: "카페에 같이 가 봐요. 페니가 손님이에요. 무엇을 주문할래요?",
    hint_en: "I'd like an Americano, please. And a warm milk for my son.",
    hint_ko: "아메리카노 하나 주세요. 그리고 아들 따뜻한 우유도요.",
    vocab: [{ word: "I'd like", meaning: "~을 주세요 (공손한 주문)" }],
  },
};

const FREE_RULES: DemoRule[] = [
  {
    match: /\b(how are you|today|day|fine|good|nice)\b/i,
    reply_en: "I'm doing great, thank you! What did you do this morning?",
    reply_ko: "저는 잘 지내요, 고마워요! 오늘 아침엔 뭐 했어요?",
    hint_en: "I got my son ready for daycare and cleaned the living room.",
    hint_ko: "아들을 어린이집 갈 준비시키고 거실을 청소했어요.",
    vocab: [{ word: "clean", meaning: "청소하다" }],
  },
  {
    match: /\b(son|baby|아들|아기)\b/i,
    reply_en: "Aw, your son is seventeen months old now, right? What is his favorite thing to do?",
    reply_ko: "아이고, 아드님이 이제 열일곱 달이죠? 제일 좋아하는 게 뭐예요?",
    hint_en: "He likes to walk around the living room and look at cars.",
    hint_ko: "거실을 걸어 다니면서 자동차를 보는 걸 좋아해요.",
    vocab: [{ word: "walk around", meaning: "걸어 다니다" }],
  },
  {
    match: /\b(cat|kitty|고양이)\b/i,
    reply_en: "Cats are the best. What does your cat do when you are busy?",
    reply_ko: "고양이가 최고죠. 페니가 바쁠 때 고양이는 뭐 해요?",
    hint_en: "He sleeps on my son's baby mat all day.",
    hint_ko: "하루 종일 아들 매트 위에서 자요.",
    vocab: [{ word: "all day", meaning: "하루 종일" }],
  },
  {
    match: /\b(tired|sleepy|exhausted|피곤)\b/i,
    reply_en: "I understand. A mom's day is really long. What helps you rest?",
    reply_ko: "이해해요. 엄마의 하루는 정말 길죠. 쉬는 데 뭐가 도움이 돼요?",
    hint_en: "I drink a cup of coffee and sit on the sofa for ten minutes.",
    hint_ko: "커피 한 잔 마시고 소파에 십 분 앉아 있어요.",
    vocab: [{ word: "rest", meaning: "쉬다" }],
  },
  {
    match: /\b(cook|dinner|lunch|breakfast|food|eat)\b/i,
    reply_en: "Yum! Who cooks at your home?",
    reply_ko: "맛있겠다! 집에서는 누가 요리해요?",
    hint_en: "I cook dinner, and my husband washes the dishes.",
    hint_ko: "제가 저녁을 하고 남편이 설거지를 해요.",
    vocab: [{ word: "wash the dishes", meaning: "설거지하다" }],
  },
  {
    match: /\b(husband|남편)\b/i,
    reply_en: "That's sweet. What do you and your husband do together on weekends?",
    reply_ko: "다정하네요. 주말엔 남편과 같이 뭐 해요?",
    hint_en: "We go grocery shopping and walk in the park with our son.",
    hint_ko: "장을 보고 아들과 공원을 걸어요.",
    vocab: [{ word: "together", meaning: "함께" }],
  },
  {
    match: /\b(work|job|office|회사)\b/i,
    reply_en: "Nice. Is your job close to your home?",
    reply_ko: "좋네요. 회사는 집에서 가까워요?",
    hint_en: "No, it takes about forty minutes by bus.",
    hint_ko: "아니요, 버스로 사십 분쯤 걸려요.",
    vocab: [{ word: "close to", meaning: "~에서 가까운" }],
  },
  {
    match: /\b(weather|cold|hot|rain|snow)\b/i,
    reply_en: "The weather is cold these days. Do you like winter?",
    reply_ko: "요즘 날씨가 추워요. 겨울을 좋아해요?",
    hint_en: "No, I don't like cold weather. I like spring.",
    hint_ko: "아니요, 추운 날씨는 싫어요. 봄을 좋아해요.",
    vocab: [{ word: "cold weather", meaning: "추운 날씨" }],
  },
  {
    match: /\b(weekend|holiday)\b/i,
    reply_en: "Weekends are busy with a baby, right? Where do you usually go?",
    reply_ko: "아기가 있으면 주말도 바쁘죠? 보통 어디에 가요?",
    hint_en: "We usually go to the park near my apartment.",
    hint_ko: "보통 아파트 근처 공원에 가요.",
    vocab: [{ word: "usually", meaning: "보통" }],
  },
];

const OPIC_RULES: DemoRule[] = [
  {
    match: /\b(home|house|apartment|room|living room|집|거실)\b/i,
    reply_en: "Good answer! Now tell me more. What do you usually do in the living room?",
    reply_ko: "좋아요! 조금 더 말해 볼까요? 거실에서 보통 뭘 해요?",
    hint_en: "I play with my son on the baby mat. We read books together.",
    hint_ko: "아들과 매트에서 놀아요. 같이 책을 읽어요.",
    vocab: [{ word: "play with", meaning: "~와 놀다" }],
  },
  {
    match: /\b(park|walk|공원)\b/i,
    reply_en: "Nice. How often do you go to the park?",
    reply_ko: "좋아요. 공원에는 얼마나 자주 가요?",
    hint_en: "I go to the park three times a week with my son.",
    hint_ko: "아들과 일주일에 세 번 가요.",
    vocab: [{ word: "how often", meaning: "얼마나 자주" }],
  },
  {
    match: /\b(cafe|coffee|americano)\b/i,
    reply_en: "Good. Describe the cafe you usually go to.",
    reply_ko: "좋아요. 자주 가는 카페를 묘사해 볼까요?",
    hint_en: "It is small and quiet. There are many chairs and soft music.",
    hint_ko: "작고 조용해요. 의자가 많고 음악이 부드러워요.",
    vocab: [{ word: "quiet", meaning: "조용한" }],
  },
  {
    match: /\b(travel|trip|jeju|travel|여행)\b/i,
    reply_en: "Great. Tell me about a trip you remember. Where did you go?",
    reply_ko: "좋아요. 기억에 남는 여행을 말해 주세요. 어디에 갔어요?",
    hint_en: "Last year, I went to Jeju with my husband. We walked on the beach.",
    hint_ko: "작년에 남편과 제주에 갔어요. 해변을 걸었어요.",
    vocab: [{ word: "last year", meaning: "작년에" }],
  },
  {
    match: /\b(shop|shopping|buy|market)\b/i,
    reply_en: "Nice. Where do you usually shop for your family?",
    reply_ko: "좋아요. 가족 물건은 보통 어디서 사요?",
    hint_en: "I usually shop at the mart near my home. It is cheap and close.",
    hint_ko: "보통 집 근처 마트에서 사요. 싸고 가까워요.",
    vocab: [{ word: "cheap", meaning: "싼" }],
  },
  {
    match: /\b(music|song|listen)\b/i,
    reply_en: "Good. What music do you listen to when you are tired?",
    reply_ko: "좋아요. 피곤할 때 어떤 음악을 들어요?",
    hint_en: "I listen to soft piano music. It makes me calm.",
    hint_ko: "부드러운 피아노 음악을 들어요. 마음이 편해져요.",
    vocab: [{ word: "calm", meaning: "차분한" }],
  },
];

const HOME_RULES: DemoRule[] = [
  {
    match: /\b(cat|kitty|고양이)\b/i,
    reply_en: "Your cat sounds lovely. Where does he sleep at night?",
    reply_ko: "고양이가 참 사랑스럽네요. 밤엔 어디서 자요?",
    hint_en: "He sleeps next to me on the bed. He is very warm.",
    hint_ko: "침대에서 제 옆에서 자요. 아주 따뜻해요.",
    vocab: [{ word: "next to", meaning: "~ 옆에" }],
  },
  {
    match: /\b(son|baby|daycare|아들|아기)\b/i,
    reply_en: "Seventeen months is a fun age. What new thing did he learn this week?",
    reply_ko: "열일곱 달은 정말 재미있는 때예요. 이번 주에 뭘 새로 배웠어요?",
    hint_en: "He learned to say \"mama\" and he walks very fast now.",
    hint_ko: "엄마라고 말하는 걸 배웠고, 이제 아주 빨리 걸어요.",
    vocab: [{ word: "learn", meaning: "배우다" }],
  },
  {
    match: /\b(living room|room|mat|거실)\b/i,
    reply_en: "The living room is your son's place, right? What toys are there?",
    reply_ko: "거실이 아들 놀이터죠? 거기엔 무슨 장난감이 있어요?",
    hint_en: "There is a baby mat, many toy cars, and a small book shelf.",
    hint_ko: "아기 매트와 장난감 자동차, 작은 책장이 있어요.",
    vocab: [{ word: "toy", meaning: "장난감" }],
  },
  {
    match: /\b(cook|kitchen|food|dinner)\b/i,
    reply_en: "What do you usually cook for your family?",
    reply_ko: "가족을 위해 보통 뭘 요리해요?",
    hint_en: "I usually cook soup and rice. My son likes egg a lot.",
    hint_ko: "보통 국과 밥을 해요. 아들은 달걀을 아주 좋아해요.",
    vocab: [{ word: "a lot", meaning: "많이" }],
  },
  {
    match: /\b(husband|남편)\b/i,
    reply_en: "What does your husband do on weekends?",
    reply_ko: "주말에 남편은 뭘 해요?",
    hint_en: "He plays with our son and cleans the house.",
    hint_ko: "아들과 놀아 주고 집을 청소해요.",
    vocab: [{ word: "clean the house", meaning: "집을 청소하다" }],
  },
];

const CAFE_RULES: DemoRule[] = [
  {
    match: /\b(americano|latte|coffee|tea|juice|milk)\b/i,
    reply_en: "Good choice! Would you like it hot or iced?",
    reply_ko: "좋은 선택이에요! 뜨겁게 드릴까요, 아이스로 드릴까요?",
    hint_en: "I'd like it hot, please.",
    hint_ko: "뜨겁게 주세요.",
    vocab: [{ word: "hot or iced", meaning: "뜨겁게 또는 아이스로" }],
  },
  {
    match: /\b(to go|here|take out|포장)\b/i,
    reply_en: "Okay, to go. Do you need a cup holder?",
    reply_ko: "네, 포장이요. 컵 홀더 필요하세요?",
    hint_en: "Yes, please. I have a baby with me.",
    hint_ko: "네, 주세요. 아기가 같이 와서요.",
    vocab: [{ word: "cup holder", meaning: "컵 홀더" }],
  },
  {
    match: /\b(baby|chair|아기)\b/i,
    reply_en: "Sure, we have a baby chair. Is your son coming with you?",
    reply_ko: "네, 아기 의자 있어요. 아드님이 같이 오세요?",
    hint_en: "Yes, my son is with me. He is seventeen months old.",
    hint_ko: "네, 아들이 같이 왔어요. 열일곱 달이에요.",
    vocab: [{ word: "come with", meaning: "~와 함께 오다" }],
  },
  {
    match: /\b(menu|sandwich|cake|bread|eat)\b/i,
    reply_en: "Here is the menu. What would you like to eat?",
    reply_ko: "여기 메뉴예요. 뭐 드시겠어요?",
    hint_en: "I'd like a sandwich and a piece of cake, please.",
    hint_ko: "샌드위치와 케이크 한 조각 주세요.",
    vocab: [{ word: "a piece of", meaning: "한 조각의" }],
  },
  {
    match: /\b(hotel|reservation|check in)\b/i,
    reply_en: "Welcome. Do you have a reservation?",
    reply_ko: "어서 오세요. 예약하셨어요?",
    hint_en: "Yes, I have a reservation under the name Yu.",
    hint_ko: "네, 유라는 이름으로 예약했어요.",
    vocab: [{ word: "reservation", meaning: "예약" }],
  },
  {
    match: /\b(airport|plane|flight|fly)\b/i,
    reply_en: "Okay. Where are you flying to?",
    reply_ko: "네. 어디로 가시나요?",
    hint_en: "I'm flying to Jeju with my family.",
    hint_ko: "가족과 제주로 가요.",
    vocab: [{ word: "fly to", meaning: "~로 비행기 타고 가다" }],
  },
  {
    match: /\b(where|restroom|toilet|bathroom|화장실)\b/i,
    reply_en: "It's over there, next to the counter. Anything else?",
    reply_ko: "저기 카운터 옆에 있어요. 더 필요한 것 있으세요?",
    hint_en: "No, thank you. That's all.",
    hint_ko: "아니요, 고마워요. 그게 다예요.",
    vocab: [{ word: "over there", meaning: "저쪽에" }],
  },
];

const FALLBACKS: Record<TopicKey, DemoLine[]> = {
  free: [
    {
      reply_en: "That sounds nice! Can you tell me a little more about it?",
      reply_ko: "좋네요! 조금만 더 이야기해 줄래요?",
      hint_en: "It is fun and a little tiring. I do it every day.",
      hint_ko: "재미있고 조금 힘들어요. 매일 해요.",
      vocab: [{ word: "a little", meaning: "조금" }],
    },
    {
      reply_en: "Good job! You used a full sentence. What did you do next?",
      reply_ko: "잘했어요! 완전한 문장으로 말했네요. 그다음엔 뭘 했어요?",
      hint_en: "Then I took a short break and drank some water.",
      hint_ko: "그다음엔 잠깐 쉬면서 물을 마셨어요.",
      vocab: [{ word: "take a break", meaning: "잠깐 쉬다" }],
    },
    {
      reply_en: "I see! And how did you feel about that?",
      reply_ko: "그렇군요! 그러고 나서 기분은 어땠어요?",
      hint_en: "I felt happy, because my son smiled a lot.",
      hint_ko: "아들이 많이 웃어서 기뻤어요.",
      vocab: [{ word: "feel happy", meaning: "기쁘다" }],
    },
  ],
  opic: [
    {
      reply_en: "Good start! Let's make it longer. Can you add one reason with \"because\"?",
      reply_ko: "좋은 시작이에요! 조금 더 길게 말해 볼까요? because로 이유를 하나 붙여 보세요.",
      hint_en: "I like it because it is quiet and close to my home.",
      hint_ko: "조용하고 집에서 가까워서 좋아해요.",
      vocab: [{ word: "because", meaning: "왜냐하면" }],
    },
    {
      reply_en: "Nice. Now tell me about the last time you did that.",
      reply_ko: "좋아요. 마지막으로 그걸 했던 때를 말해 주세요.",
      hint_en: "Last Sunday, I went there with my family in the morning.",
      hint_ko: "지난 일요일 아침에 가족과 거기 갔어요.",
      vocab: [{ word: "last Sunday", meaning: "지난 일요일" }],
    },
  ],
  home: [
    {
      reply_en: "That's a cozy picture. What happens in your home in the evening?",
      reply_ko: "포근한 풍경이네요. 저녁엔 집에서 무슨 일이 있어요?",
      hint_en: "We eat dinner together, and then I give my son a bath.",
      hint_ko: "같이 저녁을 먹고 아들을 씻겨요.",
      vocab: [{ word: "give a bath", meaning: "목욕시키다" }],
    },
    {
      reply_en: "I love that. Who is the busiest person in your home?",
      reply_ko: "정말 좋네요. 집에서 제일 바쁜 사람은 누구예요?",
      hint_en: "I am the busiest. I take care of my son all day.",
      hint_ko: "제가 제일 바빠요. 하루 종일 아들을 돌봐요.",
      vocab: [{ word: "take care of", meaning: "돌보다" }],
    },
  ],
  cafe: [
    {
      reply_en: "Sure. Is that all for you?",
      reply_ko: "네. 그게 다인가요?",
      hint_en: "Yes, that's all. How much is it?",
      hint_ko: "네, 그게 다예요. 얼마예요?",
      vocab: [{ word: "How much is it?", meaning: "얼마예요?" }],
    },
    {
      reply_en: "Okay. Would you like anything else?",
      reply_ko: "네. 더 필요한 건 없으세요?",
      hint_en: "No, thank you. Have a good day!",
      hint_ko: "아니요, 고마워요. 좋은 하루 보내세요!",
      vocab: [{ word: "anything else", meaning: "더 필요한 것" }],
    },
  ],
};

const RULES: Record<TopicKey, DemoRule[]> = {
  free: FREE_RULES,
  opic: OPIC_RULES,
  home: HOME_RULES,
  cafe: CAFE_RULES,
};

function toTalkReply(line: DemoLine, message: string): TalkReply {
  const correction = correctSentence(message);
  const suggestions = (line.vocab ?? []).slice(0, 2);
  return {
    reply_en: line.reply_en,
    reply_ko: line.reply_ko,
    correction_en: correction.corrected,
    correction_tip_ko:
      correction.tips.length > 0
        ? correction.tips.join(" ")
        : "",
    praise_ko: correction.tips.length === 0 ? correction.praise : "",
    hint_en: line.hint_en,
    hint_ko: line.hint_ko,
    vocab_suggestions: suggestions,
  };
}

export function demoOpener(topic: TopicKey): TalkReply {
  const line = OPENERS[topic];
  return {
    reply_en: line.reply_en,
    reply_ko: line.reply_ko,
    correction_en: "",
    correction_tip_ko: "",
    praise_ko: "",
    hint_en: line.hint_en,
    hint_ko: line.hint_ko,
    vocab_suggestions: line.vocab ?? [],
  };
}

export function demoReply(topic: TopicKey, message: string, turnIndex: number): TalkReply {
  const text = String(message ?? "").trim();
  const rule = RULES[topic].find((r) => r.match.test(text));
  if (rule) return toTalkReply(rule, text);
  const fallbacks = FALLBACKS[topic];
  const line = fallbacks[turnIndex % fallbacks.length];
  return toTalkReply(line, text);
}
