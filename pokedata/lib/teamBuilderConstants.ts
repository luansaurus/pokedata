export const NATURES = [
  { name: "Hardy", plus: "none", minus: "none" }, { name: "Docile", plus: "none", minus: "none" },
  { name: "Serious", plus: "none", minus: "none" }, { name: "Bashful", plus: "none", minus: "none" }, { name: "Quirky", plus: "none", minus: "none" },
  { name: "Lonely", plus: "atk", minus: "def" }, { name: "Brave", plus: "atk", minus: "spe" }, { name: "Adamant", plus: "atk", minus: "spa" }, { name: "Naughty", plus: "atk", minus: "spd" },
  { name: "Bold", plus: "def", minus: "atk" }, { name: "Relaxed", plus: "def", minus: "spe" }, { name: "Impish", plus: "def", minus: "spa" }, { name: "Lax", plus: "def", minus: "spd" },
  { name: "Modest", plus: "spa", minus: "atk" }, { name: "Mild", plus: "spa", minus: "def" }, { name: "Quiet", plus: "spa", minus: "spe" }, { name: "Rash", plus: "spa", minus: "spd" },
  { name: "Calm", plus: "spd", minus: "atk" }, { name: "Gentle", plus: "spd", minus: "def" }, { name: "Sassy", plus: "spd", minus: "spe" }, { name: "Careful", plus: "spd", minus: "spa" },
  { name: "Timid", plus: "spe", minus: "atk" }, { name: "Hasty", plus: "spe", minus: "def" }, { name: "Jolly", plus: "spe", minus: "spa" }, { name: "Naive", plus: "spe", minus: "spd" }
];

export const TYPE_COLORS: Record<string, string> = {
  normal: "#A8A77A", fire: "#EE8130", water: "#6390F0", electric: "#F7D02C",
  grass: "#7AC74C", ice: "#96D9D6", fighting: "#C22E28", poison: "#A33EA1",
  ground: "#E2BF65", flying: "#A98FF3", psychic: "#F95587", bug: "#A6B91A",
  rock: "#B6A136", ghost: "#735797", dragon: "#6F35FC", dark: "#705848",
  steel: "#B7B7CE", fairy: "#D685AD"
};