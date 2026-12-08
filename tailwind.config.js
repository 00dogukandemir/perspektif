/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      // Sabit tipografi ölçeği: eski tek seferlik boyutlar bu adlara bağlanır.
      fontSize: {
        '2xs': ['10px', '14px'],
        xs2: ['11.5px', '16px'],
        sm2: ['13px', '19px'],
        base2: ['15px', '24px'],
      },
    },
  },
  plugins: [],
};
