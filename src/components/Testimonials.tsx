import Image from "next/image";

export default function Testimonials() {
  const testimonials = [
    {
      quote: "I passed my exam with ease and confidence!",
      name: "Sarah J.",
      role: "Government Job Seeker",
      avatar: "https://i.pravatar.cc/150?img=1",
    },
    {
      quote: "MockZen made studying fun and effective!",
      name: "David R.",
      role: "University Graduate",
      avatar: "https://i.pravatar.cc/150?img=12",
    },
    {
      quote: "The best platform for exam prep.",
      name: "Emily T.",
      role: "Professional Trainer",
      avatar: "https://i.pravatar.cc/150?img=5",
    },
    {
      quote: "I feel confident and ready for my exams!",
      name: "Mike P.",
      role: "Aspiring Civil Servant",
      avatar: "https://i.pravatar.cc/150?img=33",
    },
  ];

  return (
    <section className="py-16 bg-[#DBCEF2]">
      <div className="max-w-[95%] md:max-w-[85%] mx-auto px-2 md:px-4">
        <h2 className="text-3xl font-bold text-black text-center mb-12">
          Join MockZen community and enhance your preparation
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-[#E4E6EA] rounded-lg p-6"
            >
              <svg
                viewBox="0 0 448 512"
                className="w-10 h-10 text-black mb-4"
              >
                <path
                  fill="currentColor"
                  d="M96 96C42.98 96 0 138.1 0 192s42.98 96 96 96c11.28 0 21.95-2.305 32-5.879V288c0 35.3-28.7 64-64 64c-17.67 0-32 14.33-32 32s14.33 32 32 32c70.58 0 128-57.42 128-128V192C192 138.1 149 96 96 96zM448 192c0-53.02-42.98-96-96-96s-96 42.98-96 96s42.98 96 96 96c11.28 0 21.95-2.305 32-5.879V288c0 35.3-28.7 64-64 64c-17.67 0-32 14.33-32 32s14.33 32 32 32c70.58 0 128-57.42 128-128V192z"
                />
              </svg>
              <p className="text-gray-700 font-medium mb-4">{testimonial.quote}</p>
              <div className="flex items-center gap-3">
                <Image
                  src={testimonial.avatar}
                  alt={testimonial.name}
                  width={40}
                  height={40}
                  className="rounded-full"
                  unoptimized
                />
                <div>
                  <p className="font-bold text-black text-sm">{testimonial.name}</p>
                  <p className="text-gray-600 text-xs">{testimonial.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

