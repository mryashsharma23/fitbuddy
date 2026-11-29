// kcal and protein are for ONE standard serving (approximate values)
const DIET_ALLOWS = {
  veg: ["veg"],
  egg: ["veg", "egg"],
  nonveg: ["veg", "egg", "nonveg"],
};

const MEALS = {
  breakfast: [
    {
      name: "Poha with peanuts and vegetables (1 plate)",
      kcal: 350,
      protein: 9,
      type: "veg",
    },
    {
      name: "Vegetable oats upma (1 bowl)",
      kcal: 300,
      protein: 10,
      type: "veg",
    },
    { name: "Besan chilla x2 with curd", kcal: 330, protein: 16, type: "veg" },
    { name: "Idli x3 with sambar", kcal: 300, protein: 10, type: "veg" },
    {
      name: "Paneer paratha x1 with curd",
      kcal: 400,
      protein: 16,
      type: "veg",
    },
    {
      name: "Moong dal cheela x2 with chutney",
      kcal: 280,
      protein: 15,
      type: "veg",
    },
    {
      name: "Egg bhurji (2 eggs) with 2 rotis",
      kcal: 400,
      protein: 20,
      type: "egg",
    },
    {
      name: "Boiled eggs x3 with 2 toasts",
      kcal: 400,
      protein: 22,
      type: "egg",
    },
    {
      name: "Chicken sandwich (whole wheat)",
      kcal: 380,
      protein: 24,
      type: "nonveg",
    },
  ],
  lunch: [
    {
      name: "Dal, 2 rotis, seasonal sabzi, salad",
      kcal: 480,
      protein: 18,
      type: "veg",
    },
    { name: "Rajma, 1 cup rice, salad", kcal: 520, protein: 17, type: "veg" },
    { name: "Chole, 2 rotis, salad", kcal: 520, protein: 18, type: "veg" },
    {
      name: "Paneer bhurji, 2 rotis, salad",
      kcal: 500,
      protein: 24,
      type: "veg",
    },
    {
      name: "Vegetable khichdi with curd",
      kcal: 450,
      protein: 15,
      type: "veg",
    },
    {
      name: "Soya chunk curry, rice, salad",
      kcal: 520,
      protein: 28,
      type: "veg",
    },
    {
      name: "Egg curry (2 eggs), 2 rotis, salad",
      kcal: 520,
      protein: 26,
      type: "egg",
    },
    {
      name: "Chicken curry (100 g), rice, salad",
      kcal: 560,
      protein: 32,
      type: "nonveg",
    },
    { name: "Fish curry, rice, salad", kcal: 540, protein: 30, type: "nonveg" },
  ],
  snack: [
    {
      name: "Fruit (apple or banana) with a handful of nuts",
      kcal: 200,
      protein: 5,
      type: "veg",
    },
    { name: "Roasted chana (1 cup)", kcal: 200, protein: 10, type: "veg" },
    {
      name: "Unsweetened curd or lassi with fruit",
      kcal: 180,
      protein: 8,
      type: "veg",
    },
    { name: "Sprouts chaat", kcal: 180, protein: 11, type: "veg" },
    {
      name: "Roasted makhana (1 bowl) with milk",
      kcal: 220,
      protein: 8,
      type: "veg",
    },
    { name: "Boiled eggs x2", kcal: 160, protein: 12, type: "egg" },
    {
      name: "Grilled chicken pieces (small plate)",
      kcal: 200,
      protein: 25,
      type: "nonveg",
    },
  ],
  dinner: [
    {
      name: "2 rotis, mixed vegetable sabzi, dal",
      kcal: 450,
      protein: 16,
      type: "veg",
    },
    { name: "Vegetable pulao with raita", kcal: 450, protein: 11, type: "veg" },
    {
      name: "Paneer tikka with salad and 1 roti",
      kcal: 420,
      protein: 24,
      type: "veg",
    },
    {
      name: "Moong dal khichdi with a little ghee",
      kcal: 420,
      protein: 15,
      type: "veg",
    },
    { name: "Soya keema with 2 rotis", kcal: 450, protein: 26, type: "veg" },
    {
      name: "Omelette (2 eggs), 2 rotis, salad",
      kcal: 430,
      protein: 22,
      type: "egg",
    },
    {
      name: "Grilled chicken, sabzi, 1 roti",
      kcal: 450,
      protein: 35,
      type: "nonveg",
    },
    {
      name: "Fish with vegetables and rice",
      kcal: 450,
      protein: 30,
      type: "nonveg",
    },
  ],
};

module.exports = { MEALS, DIET_ALLOWS };