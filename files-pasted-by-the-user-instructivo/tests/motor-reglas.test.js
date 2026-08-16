import { describe, expect, it } from "vitest";
import {
  calculateContextDistress,
  calculateCoping,
  calculateFamilyResources,
  calculatePersonalResources,
  calculateSatisfaction,
  calculateSymptoms,
  detectSafetyAlert,
  evaluateApplication,
  evaluatePartialApplication,
} from "../src/modules/motorReglas/motorReglas.service.js";

function answers() {
  return Array.from({ length: 20 }, (_, index) => ({ pregunta: index + 1, valor: 0 }));
}

function setValues(source, values) {
  for (const [question, value] of Object.entries(values)) source[Number(question) - 1].valor = value;
  return source;
}

function highResources(source) {
  return setValues(source, { 7: 4, 8: 4, 9: 4, 10: 4, 11: 4, 12: 4, 13: 4, 14: 4, 15: 4, 16: 4, 17: 4, 18: 4 });
}

describe("bandas de dominios", () => {
  it("clasifica todos los límites de síntomas", () => {
    expect(calculateSymptoms(setValues(answers(), { 1: 2 })).band).toBe("BAJO");
    expect(calculateSymptoms(setValues(answers(), { 1: 3 })).band).toBe("INTERMEDIO");
    expect(calculateSymptoms(setValues(answers(), { 1: 3, 2: 3 })).band).toBe("ELEVADO");
  });

  it("calcula satisfacción, afrontamiento, familia y contexto", () => {
    const source = setValues(answers(), { 7: 2, 8: 2, 9: 2, 10: 3, 11: 3, 12: 2, 13: 2, 14: 4, 15: 4, 16: 4, 17: 4, 18: 3, 19: 3, 20: 3 });
    expect(calculateSatisfaction(source)).toEqual({ score: 6, band: "INTERMEDIA" });
    expect(calculateCoping(source)).toEqual({ score: 10, band: "INTERMEDIO" });
    expect(calculateFamilyResources(source)).toEqual({ score: 19, band: "ALTOS" });
    expect(calculateContextDistress(source)).toEqual({ score: 6, band: "ELEVADO" });
  });

  it("deriva recursos personales según ambas dimensiones", () => {
    expect(calculatePersonalResources("ALTA", "ALTO")).toBe("ALTOS");
    expect(calculatePersonalResources("BAJA", "ALTO")).toBe("BAJOS");
    expect(calculatePersonalResources("ALTA", "BAJO")).toBe("BAJOS");
    expect(calculatePersonalResources("INTERMEDIA", "ALTO")).toBe("INTERMEDIOS");
  });
});

describe("alerta de seguridad", () => {
  it("evalúa P5 y P6 por separado con OR", () => {
    expect(detectSafetyAlert(setValues(answers(), { 5: 1 })).active).toBe(true);
    expect(detectSafetyAlert(setValues(answers(), { 6: 1 })).active).toBe(true);
    expect(detectSafetyAlert(answers()).active).toBe(false);
  });

  it("no convierte una respuesta ausente en cero", () => {
    const incomplete = answers().filter(({ pregunta }) => pregunta !== 5);
    expect(detectSafetyAlert(incomplete)).toMatchObject({ screening: "INCOMPLETO", active: null, p5: null, p6: 0 });
  });
});

describe("casos de perfil requeridos", () => {
  it("CP-01 conserva Perfil 1 y alerta activa", () => {
    const result = evaluateApplication(setValues(highResources(answers()), { 1: 1, 5: 1 }));
    expect(result.profile).toBe("BIENESTAR_PRESERVADO");
    expect(result.safety.active).toBe(true);
  });

  it("CP-02 asigna Perfil 3 sin alerta", () => {
    const result = evaluateApplication(setValues(answers(), { 1: 3, 2: 3, 3: 1 }));
    expect(result.profile).toBe("VULNERABILIDAD_GLOBAL");
    expect(result.safety.active).toBe(false);
  });

  it("CP-03 asigna Perfil 4", () => {
    const result = evaluateApplication(setValues(answers(), { 1: 3, 2: 1 }));
    expect(result.profile).toBe("BAJO_BIENESTAR_INDIVIDUAL_FAMILIAR");
  });

  it("CP-04 asigna Perfil 5", () => {
    const source = setValues(answers(), { 1: 3, 2: 1, 14: 4, 15: 4, 16: 4, 17: 4 });
    expect(evaluateApplication(source).profile).toBe("RECURSOS_MIXTOS");
  });

  it("CP-05 asigna Perfil 2", () => {
    const source = setValues(answers(), { 1: 2, 7: 2, 8: 2, 9: 2, 10: 3, 11: 3, 12: 2, 13: 2, 14: 4, 15: 4, 16: 4, 17: 4, 18: 4 });
    expect(evaluateApplication(source).profile).toBe("RECURSOS_MODERADOS");
  });

  it("CP-08 no convierte malestar contextual elevado en alerta o ruta", () => {
    const result = evaluateApplication(setValues(highResources(answers()), { 19: 4, 20: 4 }));
    expect(result.profile).toBe("BIENESTAR_PRESERVADO");
    expect(result.contextDistress).toMatchObject({ score: 8, band: "ELEVADO" });
    expect(result.safety.active).toBe(false);
  });

  it("registra la versión exacta del algoritmo", () => {
    expect(evaluateApplication(highResources(answers())).versionAlgoritmo).toBe("RULES-1.0");
  });
});

describe("aplicaciones incompletas", () => {
  it("CP-06 conserva P5 ausente y marca el tamizaje incompleto", () => {
    const source = highResources(answers()).filter(({ pregunta }) => pregunta !== 5);
    const result = evaluatePartialApplication(source);
    expect(result.safety).toMatchObject({ screening: "INCOMPLETO", active: null, p5: null, p6: 0 });
    expect(result.missingQuestions).toEqual([5]);
    expect(result.profile).toBe("BIENESTAR_PRESERVADO");
  });

  it("CP-07 no asigna perfil cuando faltan tres preguntas no relacionadas con seguridad", () => {
    const source = highResources(answers()).filter(({ pregunta }) => ![7, 19, 20].includes(pregunta));
    const result = evaluatePartialApplication(source);
    expect(result.missingNonSafetyCount).toBe(3);
    expect(result.profile).toBeNull();
  });

  it("marca solamente el dominio afectado como incompleto", () => {
    const source = highResources(answers()).filter(({ pregunta }) => pregunta !== 11);
    const result = evaluatePartialApplication(source);
    expect(result.coping).toEqual({ status: "INCOMPLETO", score: null, band: null });
    expect(result.satisfaction.status).toBe("COMPLETO");
    expect(result.personalResourcesStatus).toBe("INCOMPLETO");
    expect(result.personalResources).toBeNull();
    expect(result.profile).toBeNull();
  });

  it("puede clasificar si solo está incompleto el contexto", () => {
    const source = highResources(answers()).filter(({ pregunta }) => pregunta !== 20);
    const result = evaluatePartialApplication(source);
    expect(result.contextDistress.status).toBe("INCOMPLETO");
    expect(result.profile).toBe("BIENESTAR_PRESERVADO");
  });
});
