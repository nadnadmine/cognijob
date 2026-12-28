import { useNavigate } from "react-router-dom";
import HeroImg from "/src/assets/LandingPages/Landing.png";

export default function Hero() {
  const navigate = useNavigate();

  const handleExploreJobs = () => {
    navigate("/jobs");
  };

  return (
    <section
      id="main"
      className="w-full min-h-screen flex flex-col overflow-hidden pt-[80px]"
      style={{
        background: 'linear-gradient(180deg, #E6CDEE 25.96%, #D6CDEE 50.48%, #CDD6EE 77.88%)',
        fontFamily: 'Poppins',
      }}
    >
      {/* KONTEN ATAS HERO */}
      <div className="flex-1 flex flex-col lg:flex-row items-center justify-between max-w-[1280px] mx-auto w-full px-6 md:px-16 mt-8 gap-10">
        {/* Kolom Kiri */}
        <div className="max-w-[540px] flex flex-col gap-5 text-left">
          <p className="font-extralight text-[16px] md:text-[18px] text-[#0B173D]/70 uppercase pb-1">
            Rekrutmen Tanpa Bias
          </p>
          <h1 className="text-[28px] md:text-[34px] font-bold leading-[1.3] text-[#0B173D] pb-1">
            Karier terbaik dimulai dari <br className="hidden sm:inline" />
            kesempatan yang{' '}
            <span className="italic text-[#1E42AC]">setara</span>
          </h1>
          <p className="text-[14px] md:text-[15px] font-normal leading-[1.6] text-[#000000] max-w-[460px]">
            CogniJob menyembunyikan identitas sensitif agar kamu dinilai dari
            kompetensi, bukan nama, foto, atau gender. Proses melamar yang
            transparan, adil, dan efisien — semuanya dalam satu platform.
          </p>
          <div className="flex flex-wrap items-center gap-6 mt-1">
            <button
              type="button"
              onClick={handleExploreJobs}
              className="bg-[#0B173D] text-white px-7 md:px-8 py-3 rounded-full font-semibold text-[16px] md:text-[18px] hover:bg-[#1a2d5a] hover:scale-[1.03] transition-all duration-200 shadow-md cursor-pointer"
            >
              Explore Jobs ⭢
            </button>
            <a
              href="#cara-kerja"
              className="text-[16px] md:text-[18px] font-extralight text-[#0B173D] hover:opacity-60 transition-opacity duration-200"
            >
              Lihat cara kerjanya
            </a>
          </div>
        </div>

        {/* Gambar landing */}
        <div className="w-full max-w-[360px] lg:max-w-[480px] flex items-center justify-center relative">
          <img
            src={HeroImg}
            alt="Hero Illustration"
            className="w-full h-auto max-h-[420px] object-contain"
          />
        </div>
      </div>

      {/* STATS */}
      <div className="w-full border-t-2 border-black/30 mt-12">
        <div className="max-w-[1280px] mx-auto px-6 md:px-16 grid grid-cols-1 sm:grid-cols-3 gap-6 pb-12 pt-10">
          <div className="flex flex-col items-start text-left">
            <p className="text-[27px] font-semibold text-[#0B173D] leading-tight">99.7%</p>
            <p className="text-[14px] font-light text-[#0B173D]/80 mt-2 max-w-[220px] leading-[1.6]">
              Masyarakat Indonesia masih memiliki bias gender
            </p>
          </div>

          <div className="flex flex-col items-start text-left">
            <p className="text-[27px] font-semibold text-[#0B173D] leading-tight">53%</p>
            <p className="text-[14px] font-light text-[#0B173D]/80 mt-2 max-w-[220px] leading-[1.6]">
              Perempuan berpartisipasi dalam angkatan kerja
            </p>
          </div>

          <div className="flex flex-col items-start text-left">
            <p className="text-[27px] font-semibold text-[#0B173D] leading-tight">1 Platform</p>
            <p className="text-[14px] font-light text-[#0B173D]/80 mt-2 max-w-[230px] leading-[1.6]">
              Cari kerja, melamar, pantau, dan nilai perusahaan
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
