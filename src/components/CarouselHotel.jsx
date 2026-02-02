import { Carousel } from "react-bootstrap";

function CarouselHotel() {
  // Verificá que estas URLs carguen en tu navegador
  const slides = [
    {
      img: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1920&q=80",
      title: "La Esencia del Lujo",
      desc: "Un refugio de sofisticación en el corazón de Salta."
    },
    {
      img: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1920&q=80",
      title: "Vistas Inolvidables",
      desc: "Despertá con la majestuosidad de los cerros en tu ventana."
    },
    {
      img: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1920&q=80",
      title: "Experiencias Únicas",
      desc: "Gastronomía de autor y servicios diseñados para tu bienestar."
    }
  ];

  return (
    <div className="carousel-wrapper">
      <Carousel fade interval={5000} indicators={true} controls={true} pause="hover">
        {slides.map((slide, index) => (
          <Carousel.Item key={`slide-${index}`}>
            <div className="carousel-image-container" style={{ position: 'relative', height: '85vh', backgroundColor: '#1a1a1a' }}>
              <img
                className="d-block w-100"
                src={slide.img}
                alt={slide.title}
                style={{ height: "100%", objectFit: "cover" }}
                // Si la imagen falla, no rompe el carrusel
                onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1920&auto=format&fit=crop'; }} 
              />
              <div className="carousel-overlay"></div>
            </div>
            
            <Carousel.Caption className="mb-5 pb-5">
              <h1 className="luxury-title animate-up">{slide.title}</h1>
              <p className="luxury-subtitle animate-up-delay">{slide.desc}</p>
            </Carousel.Caption>
          </Carousel.Item>
        ))}
      </Carousel>

      <style>{`
        .luxury-title {
          font-family: 'Playfair Display', serif;
          font-size: clamp(2rem, 5vw, 3.5rem);
          font-weight: 700;
          text-shadow: 2px 2px 15px rgba(0,0,0,0.5);
        }
        .luxury-subtitle {
          font-size: clamp(0.8rem, 2vw, 1.2rem);
          letter-spacing: 4px;
          text-transform: uppercase;
          font-weight: 300;
        }
        .carousel-overlay {
          position: absolute;
          top: 0; left: 0; width: 100%; height: 100%;
          background: linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.6) 100%);
        }
        .animate-up { animation: fadeInUp 1s ease-out forwards; }
        .animate-up-delay { animation: fadeInUp 1.5s ease-out forwards; }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

export default CarouselHotel;
