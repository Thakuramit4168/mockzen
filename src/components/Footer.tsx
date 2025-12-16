import Image from "next/image";

export default function Footer() {
  return (
    <footer className="bg-gradient-to-b from-black to-gray-900 text-white">
      <div className="max-w-[95%] md:max-w-[85%] mx-auto px-2 md:px-4 py-12">
        {/* Top Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-8">
          {/* Brand Logo */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Image
                src="/images/mockzen_log_without_bg.png"
                alt="MockZen Logo"
                width={28}
                height={28}
              />
              <span className="text-white font-bold text-lg">MockZen</span>
            </div>
          </div>

          {/* Learn about us */}
          <div>
            <h3 className="font-bold text-white mb-4 text-sm">Learn about us</h3>
            <ul className="space-y-2">
              <li><a href="#" className="text-white hover:underline text-sm">About MockZen</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Careers</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Media inquiries</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Subscription Plans</a></li>
            </ul>
          </div>

          {/* Help center */}
          <div>
            <h3 className="font-bold text-white mb-4 text-sm">Help center</h3>
            <ul className="space-y-2">
              <li><a href="#" className="text-white hover:underline text-sm">Customer support</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Frequently Asked Questions</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Need assistance?</a></li>
            </ul>
          </div>

          {/* Join our community */}
          <div>
            <h3 className="font-bold text-white mb-4 text-sm">Join our community</h3>
            <ul className="space-y-2">
              <li><a href="#" className="text-white hover:underline text-sm">LinkedIn</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Follow us on Instagram</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Follow us on Twitter</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Join us on Discord</a></li>
            </ul>
          </div>

          {/* Download the app */}
          <div>
            <h3 className="font-bold text-white mb-4 text-sm">Download the app</h3>
            <div className="space-y-3">
              <button className="w-full bg-[#DBCEF2] rounded-lg px-4 py-3 flex items-center gap-3 cursor-pointer">
                <svg viewBox="0 0 384 512" className="w-7 h-7 text-black flex-shrink-0">
                  <path
                    fill="currentColor"
                    d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"
                  />
                </svg>
                <div className="flex flex-col text-left">
                  <span className="text-black text-xs">Get it on the</span>
                  <span className="text-black font-bold text-sm">App Store</span>
                </div>
              </button>
              <button className="w-full bg-[#DBCEF2] rounded-lg px-4 py-3 flex items-center gap-3 cursor-pointer">
                <svg viewBox="0 0 576 512" className="w-7 h-7 text-black flex-shrink-0">
                  <path
                    fill="currentColor"
                    d="M420.55,301.93a24,24,0,1,1,24-24,24,24,0,0,1-24,24m-265.1,0a24,24,0,1,1,24-24,24,24,0,0,1-24,24m273.7-144.48,47.94-83a10,10,0,1,0-17.27-10h0l-48.54,84.07a301.25,301.25,0,0,0-246.56,0L116.18,64.45a10,10,0,1,0-17.27,10h0l47.94,83C64.53,202.22,8.24,285.55,0,384H576c-8.24-98.45-64.54-181.78-146.85-226.55"
                  />
                </svg>
                <div className="flex flex-col text-left">
                  <span className="text-black text-xs">Get it on</span>
                  <span className="text-black font-bold text-sm">Google Play</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-700 my-8"></div>

        {/* Bottom Section */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          {/* Copyright */}
          <div>
            <p className="font-bold text-white mb-2 text-sm">MockZen</p>
            <p className="text-white text-xs">2021 © MockZen</p>
            <p className="text-white text-xs">All rights reserved.</p>
          </div>

          {/* General Navigation */}
          <div>
            <ul className="space-y-2">
              <li><a href="#" className="text-white hover:underline text-sm">Home</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Pricing</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">About us</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Contact</a></li>
            </ul>
          </div>

          {/* Social Media */}
          <div>
            <ul className="space-y-2">
              <li><a href="#" className="text-white hover:underline text-sm">Facebook</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Instagram</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Twitter</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Linkedin</a></li>
            </ul>
          </div>

          {/* Legal/Policy */}
          <div>
            <ul className="space-y-2">
              <li><a href="#" className="text-white hover:underline text-sm">Privacy Policy</a></li>
              <li><a href="#" className="text-white hover:underline text-sm">Terms Of Service</a></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}

