import {useState} from 'react';

export function BookMeView() {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');

  const formattedMessage = [
    'Hello AYBULLO Booking,',
    name ? `Name: ${name}` : '',
    date ? `Event Date: ${date}` : '',
    location ? `Location: ${location}` : '',
    message ? `Details: ${message}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    formattedMessage || 'Hello AYBULLO, I would like to book you for an event.',
  )}`;

  const isReady = name.trim().length > 0 || date.trim().length > 0 || location.trim().length > 0 || message.trim().length > 0;

  return (
    <section
      aria-label="Book Me"
      className="rounded-2xl border border-white/10 bg-[#0D0D0D] p-5 sm:p-6"
    >
      <div className="mb-5">
        <h2 className="text-xl font-extrabold tracking-wide text-white">
          BOOK <span className="text-[#F5BE3F]">AYBULLO</span>
        </h2>
        <p className="mt-1 text-xs text-white/65">
          Send your booking details directly via WhatsApp.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="book-name" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
            NAME
          </label>
          <input
            id="book-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name or promoter name"
            className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="book-date" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
            DATE
          </label>
          <input
            id="book-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm text-white focus:border-[#F5BE3F] focus:outline-none [color-scheme:dark]"
          />
        </div>

        <div>
          <label htmlFor="book-location" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
            LOCATION
          </label>
          <input
            id="book-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Venue, city, or province"
            className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="book-message" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
            MESSAGE
          </label>
          <textarea
            id="book-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Event type, set time, or booking inquiry..."
            className="w-full rounded-xl border border-white/15 bg-black p-3.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
          />
        </div>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#F5BE3F] px-6 py-3 text-sm font-extrabold tracking-wider text-black gold-btn-glow transition hover:bg-[#FFD05B] active:scale-[0.99] ${
            isReady ? 'opacity-100' : 'opacity-90'
          }`}
        >
          BOOK VIA WHATSAPP
        </a>
      </div>
    </section>
  );
}
