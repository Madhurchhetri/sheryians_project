import gsap from 'gsap'
import { ScrollTrigger } from "gsap/ScrollTrigger";
import './style.css'

gsap.registerPlugin(ScrollTrigger);

gsap.set('.imageDiv',{
  scale:0.3,
  rotate:-180
})
gsap.set('.content',{
  gap: "35rem",
  opacity:0
})

gsap.set("img",{
 filter:"blur(20px)"
})

const tl = gsap.timeline({
    scrollTrigger:{
    trigger:".page2",
    start:"top top",
    end:"top -100%",
    scrub:true,
    pin:true
  }
})

tl.to('.imageDiv',{
  scale:1,
  duration:1,
  ease:"power4.out",
   borderRadius:0, 
   rotate:0,
}).to("img",{
 filter:"brightness(0.5)"
},'<').to('.content',{
  gap:"3rem",
   zIndex: 2,
   opacity:2,
},"<")

