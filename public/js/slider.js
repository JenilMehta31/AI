const slides = document.querySelectorAll(".slide");
const dots = document.querySelectorAll(".dot");

const slider = document.querySelector(".slider-container");

const currentSlide = document.getElementById("currentSlide");

let current = 0;
let interval;

// ----------------------------

function showSlide(index){

    slides.forEach(slide=>slide.classList.remove("active"));

    dots.forEach(dot=>dot.classList.remove("active"));

    slides[index].classList.add("active");

    dots[index].classList.add("active");

    currentSlide.textContent=
        String(index+1).padStart(2,"0");

}

// ----------------------------

function nextSlide(){

    current++;

    if(current>=slides.length){

        current=0;

    }

    showSlide(current);

}

// ----------------------------

function startAutoSlide(){

    clearInterval(interval);

    interval=setInterval(nextSlide,4000);

}

// ----------------------------

dots.forEach(dot=>{

    dot.addEventListener("click",()=>{

        current=parseInt(dot.dataset.index);

        showSlide(current);

        startAutoSlide();

    });

});

// ----------------------------

slider.addEventListener("mouseenter",()=>{

    clearInterval(interval);

});

slider.addEventListener("mouseleave",()=>{

    startAutoSlide();

});

// ----------------------------
// Optional Keyboard Navigation
// ----------------------------

document.addEventListener("keydown",(e)=>{

    if(e.key==="ArrowRight"){

        nextSlide();

        startAutoSlide();

    }

    if(e.key==="ArrowLeft"){

        current--;

        if(current<0){

            current=slides.length-1;

        }

        showSlide(current);

        startAutoSlide();

    }

});

// ----------------------------

showSlide(current);

startAutoSlide();