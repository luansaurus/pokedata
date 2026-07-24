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

// Ícone + cor por tipo, usado em cards de pokémon (TeamSlot, etc.)
// Diferente de TYPE_COLORS acima, que é só cor pura pro seletor de tema do time.
export const TYPE_DATA: Record<string, { icon: string, color: string }> = {
  normal: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/normal.svg", color: "#A8A77A" },
  fire: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/fire.svg", color: "#EE8130" },
  water: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/water.svg", color: "#6390F0" },
  electric: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/electric.svg", color: "#F7D02C" },
  grass: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/grass.svg", color: "#7AC74C" },
  ice: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/ice.svg", color: "#96D9D6" },
  fighting: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/fighting.svg", color: "#C22E28" },
  poison: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/poison.svg", color: "#A33EA1" },
  ground: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/ground.svg", color: "#E2BF65" },
  flying: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/flying.svg", color: "#A98FF3" },
  psychic: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/psychic.svg", color: "#F95587" },
  bug: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/bug.svg", color: "#A6B91A" },
  rock: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/rock.svg", color: "#B6A136" },
  ghost: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/ghost.svg", color: "#735797" },
  dragon: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/dragon.svg", color: "#6F35FC" },
  dark: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/dark.svg", color: "#705848" },
  steel: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/steel.svg", color: "#B7B7CE" },
  fairy: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/fairy.svg", color: "#D685AD" }
};