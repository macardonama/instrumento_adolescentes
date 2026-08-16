export const RULES_VERSION = "RULES-1.0";

function toAnswerMap(answers) {
  return answers instanceof Map
    ? answers
    : new Map(answers.map(({ pregunta, valor }) => [pregunta, valor]));
}

function sumRequired(answerMap, questions) {
  return questions.reduce((total, question) => {
    const value = answerMap.get(question);
    if (value === undefined || value === null) throw new Error(`P${question} es requerida para calcular este dominio`);
    return total + value;
  }, 0);
}

function result(score, band) {
  return Object.freeze({ score, band });
}

export function calculateSymptoms(answers) {
  const score = sumRequired(toAnswerMap(answers), [1, 2, 3, 4]);
  return result(score, score <= 2 ? "BAJO" : score <= 5 ? "INTERMEDIO" : "ELEVADO");
}

export function detectSafetyAlert(answers) {
  const map = toAnswerMap(answers);
  const p5 = map.get(5);
  const p6 = map.get(6);
  if (p5 === undefined || p5 === null || p6 === undefined || p6 === null) {
    return Object.freeze({ screening: "INCOMPLETO", active: null, p5: p5 ?? null, p6: p6 ?? null });
  }
  return Object.freeze({ screening: "COMPLETO", active: p5 > 0 || p6 > 0, p5, p6 });
}

export function calculateSatisfaction(answers) {
  const score = sumRequired(toAnswerMap(answers), [7, 8, 9]);
  return result(score, score <= 5 ? "BAJA" : score <= 9 ? "INTERMEDIA" : "ALTA");
}

export function calculateCoping(answers) {
  const score = sumRequired(toAnswerMap(answers), [10, 11, 12, 13]);
  return result(score, score <= 9 ? "BAJO" : score <= 14 ? "INTERMEDIO" : "ALTO");
}

export function calculateFamilyResources(answers) {
  const score = sumRequired(toAnswerMap(answers), [14, 15, 16, 17, 18]);
  return result(score, score <= 15 ? "BAJOS" : score <= 18 ? "INTERMEDIOS" : "ALTOS");
}

export function calculateContextDistress(answers) {
  const score = sumRequired(toAnswerMap(answers), [19, 20]);
  return result(score, score <= 2 ? "BAJO" : score <= 5 ? "INTERMEDIO" : "ELEVADO");
}

export function calculatePersonalResources(satisfactionBand, copingBand) {
  if (satisfactionBand === "ALTA" && copingBand === "ALTO") return "ALTOS";
  if (satisfactionBand === "BAJA" || copingBand === "BAJO") return "BAJOS";
  return "INTERMEDIOS";
}

export function classifyOperationalProfile(symptomsScore, personalResources, familyResources) {
  if (symptomsScore >= 6) return "VULNERABILIDAD_GLOBAL";
  if (personalResources === "BAJOS" && familyResources === "BAJOS") return "BAJO_BIENESTAR_INDIVIDUAL_FAMILIAR";
  const exactlyOneLow = (personalResources === "BAJOS") !== (familyResources === "BAJOS");
  if (exactlyOneLow) return "RECURSOS_MIXTOS";
  if (symptomsScore <= 2 && personalResources === "ALTOS" && familyResources === "ALTOS") return "BIENESTAR_PRESERVADO";
  return "RECURSOS_MODERADOS";
}

function calculateIfComplete(answers, questions, calculator) {
  const map = toAnswerMap(answers);
  if (questions.some((question) => map.get(question) === undefined || map.get(question) === null)) {
    return Object.freeze({ status: "INCOMPLETO", score: null, band: null });
  }
  return Object.freeze({ status: "COMPLETO", ...calculator(map) });
}

export function evaluatePartialApplication(answers) {
  const map = toAnswerMap(answers);
  const missingQuestions = Array.from({ length: 20 }, (_, index) => index + 1).filter((question) => !map.has(question) || map.get(question) === null);
  const missingNonSafetyCount = missingQuestions.filter((question) => question !== 5 && question !== 6).length;
  const symptoms = calculateIfComplete(map, [1, 2, 3, 4], calculateSymptoms);
  const satisfaction = calculateIfComplete(map, [7, 8, 9], calculateSatisfaction);
  const coping = calculateIfComplete(map, [10, 11, 12, 13], calculateCoping);
  const familyResources = calculateIfComplete(map, [14, 15, 16, 17, 18], calculateFamilyResources);
  const contextDistress = calculateIfComplete(map, [19, 20], calculateContextDistress);
  const safety = detectSafetyAlert(map);
  const personalComplete = satisfaction.status === "COMPLETO" && coping.status === "COMPLETO";
  const personalResources = personalComplete ? calculatePersonalResources(satisfaction.band, coping.band) : null;
  const canClassify = missingNonSafetyCount <= 2
    && symptoms.status === "COMPLETO"
    && personalComplete
    && familyResources.status === "COMPLETO";
  const profile = canClassify
    ? classifyOperationalProfile(symptoms.score, personalResources, familyResources.band)
    : null;

  return Object.freeze({
    versionAlgoritmo: RULES_VERSION,
    missingQuestions: Object.freeze(missingQuestions),
    missingNonSafetyCount,
    symptoms,
    safety,
    satisfaction,
    coping,
    personalResourcesStatus: personalComplete ? "COMPLETO" : "INCOMPLETO",
    personalResources,
    familyResources,
    contextDistress,
    profile,
  });
}

export function evaluateApplication(answers) {
  const result = evaluatePartialApplication(answers);
  if (result.missingQuestions.length > 0) throw new Error("Se requieren P1-P20 para una evaluación completa");
  return result;
}
