const v = n => `rgb(var(--${n}) / <alpha-value>)`
export default {content:['./index.html','./src/**/*.{ts,tsx}'],theme:{extend:{colors:{bg:v('bg'),card:v('card'),line:v('line'),accent:v('accent'),fg:v('fg')}}},plugins:[]}
