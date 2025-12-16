export default function Pricing() {
  const plans = [
    {
      title: "Standard",
      price: "$19",
      period: "/ month",
      icon: (
        <svg viewBox="0 0 576 512" className="w-8 h-8 text-black">
          <path
            fill="currentColor"
            d="M512 32C547.3 32 576 60.65 576 96V128H0V96C0 60.65 28.65 32 64 32H512zM576 416C576 451.3 547.3 480 512 480H64C28.65 480 0 451.3 0 416V224H576V416zM112 352C103.2 352 96 359.2 96 368C96 376.8 103.2 384 112 384H176C184.8 384 192 376.8 192 368C192 359.2 184.8 352 176 352H112zM240 384H368C376.8 384 384 376.8 384 368C384 359.2 376.8 352 368 352H240C231.2 352 224 359.2 224 368C224 376.8 231.2 384 240 384z"
          />
        </svg>
      ),
      features: [
        { text: "5 mock tests monthly", included: true },
        { text: "Test preparation library", included: false },
        { text: "Join the study community", included: false },
      ],
      buttonText: "Select Basic",
      buttonBg: "#E4E6EA",
      buttonTextColor: "text-black",
    },
    {
      title: "Basic",
      price: "$29",
      period: "/ month",
      icon: (
        <svg viewBox="0 0 576 512" className="w-8 h-8 text-black">
          <path
            fill="currentColor"
            d="M381.2 150.3L524.9 171.5C536.8 173.2 546.8 181.6 550.6 193.1C554.4 204.7 551.3 217.3 542.7 225.9L438.5 328.1L463.1 474.7C465.1 486.7 460.2 498.9 450.2 506C440.3 513.1 427.2 514 416.5 508.3L288.1 439.8L159.8 508.3C149 514 135.9 513.1 126 506C116.1 498.9 111.1 486.7 113.2 474.7L137.8 328.1L33.58 225.9C24.97 217.3 21.91 204.7 25.69 193.1C29.46 181.6 39.43 173.2 51.42 171.5L195 150.3L259.4 17.97C264.7 6.954 275.9-.0391 288.1-.0391C300.4-.0391 311.6 6.954 316.9 17.97L381.2 150.3z"
          />
        </svg>
      ),
      features: [
        { text: "10 mock tests monthly", included: true },
        { text: "Test preparation library", included: true },
        { text: "Join the study community", included: false },
      ],
      buttonText: "Select Pro",
      buttonBg: "#6E24F0",
      buttonTextColor: "text-white",
    },
    {
      title: "Pro",
      price: "$49",
      period: "/ month",
      icon: (
        <svg viewBox="0 0 576 512" className="w-8 h-8 text-black">
          <path
            fill="currentColor"
            d="M576 136c0 22.09-17.91 40-40 40c-.248 0-.4551-.1266-.7031-.1305l-50.52 277.9C482 468.9 468.8 480 453.3 480H122.7c-15.46 0-28.72-11.06-31.48-26.27L40.71 175.9C40.46 175.9 40.25 176 39.1 176c-22.09 0-40-17.91-40-40S17.91 96 39.1 96s40 17.91 40 40c0 8.998-3.521 16.89-8.537 23.57l89.63 71.7c15.91 12.73 39.5 7.544 48.61-10.68l57.6-115.2C255.1 98.34 247.1 86.34 247.1 72C247.1 49.91 265.9 32 288 32s39.1 17.91 39.1 40c0 14.34-7.963 26.34-19.3 33.4l57.6 115.2c9.111 18.22 32.71 23.4 48.61 10.68l89.63-71.7C499.5 152.9 496 144.1 496 136C496 113.9 513.9 96 536 96S576 113.9 576 136z"
          />
        </svg>
      ),
      features: [
        { text: "Unlimited mock tests", included: true },
        { text: "Test preparation library", included: true },
        { text: "Join the study community", included: true },
      ],
      buttonText: "Select Basic",
      buttonBg: "#E4E6EA",
      buttonTextColor: "text-black",
    },
  ];

  return (
    <section className="py-16 bg-white">
      <div className="max-w-[95%] md:max-w-[85%] mx-auto px-2 md:px-4">
        <h2 className="text-3xl font-bold text-black text-center mb-12">
          Choose your plan
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan, index) => (
            <div
              key={index}
              className="bg-[#DBCEF2] rounded-lg p-6 relative"
            >
              <div className="absolute top-4 right-4">
                {plan.icon}
              </div>
              <h3 className="text-2xl font-bold text-black mb-2">{plan.title}</h3>
              <div className="mb-6">
                <span className="text-3xl font-bold text-black">{plan.price}</span>
                <span className="text-gray-700 font-medium">{plan.period}</span>
              </div>
              <ul className="space-y-3 mb-6">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    {feature.included ? (
                      <svg
                        className="w-5 h-5 text-green-600"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-5 h-5 text-red-600"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                    <span className="text-gray-700 font-medium">{feature.text}</span>
                  </li>
                ))}
              </ul>
              <button
                className="w-full py-3 rounded font-semibold cursor-pointer"
                style={{ backgroundColor: plan.buttonBg }}
              >
                <span className={plan.buttonTextColor}>{plan.buttonText}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

