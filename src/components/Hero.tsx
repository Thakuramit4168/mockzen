import Image from "next/image";

export default function Hero() {
  return (
    <main className="max-w-[95%] md:max-w-[85%] mx-auto px-2 md:px-4 py-8 md:py-8">
      <div className="flex flex-col md:flex-row items-center gap-12">
        {/* Left Side: Text and CTA */}
        <div className="w-full md:w-1/2">
          <div className="w-full md:w-[80%] text-center md:text-left">
            <h1 className="text-2xl md:text-5xl font-bold text-gray-700 mb-6 leading-tight">
              jnack hovernmont maxs with AI-Generated dock stress
            </h1>
          </div>
          <div className="flex justify-center md:justify-start">
            <button className="px-6 py-3 bg-[#6E24F0] text-white rounded font-semibold cursor-pointer">
              Get Started
            </button>
          </div>
        </div>

        {/* Right Side: Illustration */}
        <div className="w-full md:w-1/2 flex items-center justify-center md:justify-end">
          <Image
            src="/images/Homepage_hero_section_image.png"
            alt="Hero Illustration"
            width={500}
            height={500}
            className="w-[300px] md:w-[500px] h-auto"
          />
        </div>
      </div>
    </main>
  );
}

