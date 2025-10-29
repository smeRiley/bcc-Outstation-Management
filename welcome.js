document.addEventListener("DOMContentLoaded", function() {
    let slideIndex = 0;
    const slides = document.querySelectorAll(".slide");
    const dots = document.querySelectorAll(".dot");

    if (slides.length === 0) {
        console.error("No slides found. Check your HTML structure.");
        return;
    }

    function showSlides() {
        slides.forEach((slide) => slide.classList.remove("active"));
        dots.forEach((dot) => dot.classList.remove("active"));

        slideIndex = (slideIndex + 1) % slides.length;
        slides[slideIndex].classList.add("active");
        dots[slideIndex].classList.add("active");

        setTimeout(showSlides, 5000); // Change slide every 5 seconds
    }

    // Allow clicking dots to manually switch slides
    dots.forEach((dot, index) => {
        dot.addEventListener("click", () => {
            slides.forEach((slide) => slide.classList.remove("active"));
            dots.forEach((d) => d.classList.remove("active"));

            slideIndex = index;
            slides[slideIndex].classList.add("active");
            dots[slideIndex].classList.add("active");
        });
    });

    showSlides();
});