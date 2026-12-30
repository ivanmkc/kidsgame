import type { Lang } from "../lang";

export interface Exercise {
  skill: string;
  voice: string[];
  picture: string;
  answer: string;
  other: string;
}

export function exercises(screen: string, lang: Lang): Exercise[] {
  const local = (en: string, ja: string, cmn: string, yue: string) =>
    ({ en, ja, cmn, yue })[lang];
  const howMany = local("How many dots?", "いくつある？", "有几个点？", "有幾多點？");
  const same = local("Find the same amount.", "同じ数をさがそう。", "找出一样多的。", "搵一樣咁多嘅。");
  const missing = local("How many more make five?", "あといくつで五つ？", "再加几个是五？", "仲差幾多就有五個？");
  const pattern = local("What comes next?", "つぎはどれ？", "下一个是什么？", "下一個係乜嘢？");
  switch (screen) {
    case "numbers":
      return ["●", "● ●", " ● \n● ●"].map((picture, i) => ({
        skill: "quantity", voice: [howMany], picture, answer: String(i + 1), other: String((i + 1) % 3 + 1),
      }));
    case "compare":
      return [
        { skill: "equal", voice: [same], picture: "🍎 🍎 🍎", answer: "● ● ●", other: "● ●" },
        { skill: "equal", voice: [same], picture: "⭐ ⭐", answer: "🍎🍎", other: "🍎🍎🍎" },
        { skill: "parts", voice: [missing], picture: "● ● ● ○ ○", answer: "2", other: "3" },
        { skill: "parts", voice: [missing], picture: "● ●  +  ?  =  5", answer: "3", other: "2" },
        { skill: "parts", voice: [missing], picture: "● ● ● ●  +  ?  =  5", answer: "1", other: "4" },
      ];
    case "cm-shapes":
    case "count":
      return [
        { skill: "patterns", voice: [pattern], picture: "▲ ● ▲ ● ?", answer: "▲", other: "●" },
        { skill: "patterns", voice: [pattern], picture: "■ ■ ▲ ■ ■ ?", answer: "▲", other: "■" },
        { skill: "patterns", voice: [pattern], picture: "● ▲ ■ ● ▲ ?", answer: "■", other: "▲" },
      ];
    case "letters":
      return lang === "en" ? [
        { skill: "blend", voice: ["Listen", "kuh", "at", "cat"], picture: "C · AT", answer: "🐱", other: "🐶" },
        { skill: "blend", voice: ["huh", "at"], picture: "H · AT", answer: "🎩", other: "🐱" },
        { skill: "blend", voice: ["buh", "at"], picture: "B · AT", answer: "🦇", other: "🎩" },
      ] : [];
    case "bingo":
      return [
        { skill: "phrase", picture: "👂", answer: "🐶🍎", other: "🐶🍌",
          voice: [local("Dog and apple", "いぬとりんご", "小狗和苹果", "狗仔同蘋果")] },
        { skill: "phrase", picture: "👂", answer: "🐱🍌", other: "🐶🍌",
          voice: [local("Cat and banana", "ねことバナナ", "小猫和香蕉", "貓仔同香蕉")] },
        { skill: "phrase", picture: "👂", answer: "🐱🍎", other: "🐱🍌",
          voice: [local("The cat has an apple.", "ねこがりんごを持っているよ。", "小猫有一个苹果。", "貓仔有個蘋果。")] },
      ];
    default: return [];
  }
}
