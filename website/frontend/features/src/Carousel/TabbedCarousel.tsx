import { useRef, useState } from 'react';

interface CarouselProps {
  tabs: string[];
  children: React.ReactNode[];
}

const Carousel = ({ tabs, children }: CarouselProps) => {
  const [currentTab, setCurrentTab] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const handleTabClick = (index: number) => {
    setCurrentTab(index);
    const tabElement = document.querySelector(`.tab-${index}`);

    if (tabElement && scrollContainerRef.current) {
      const offset =
        tabElement.getBoundingClientRect().left -
        scrollContainerRef.current.getBoundingClientRect().left;
      scrollContainerRef.current.scrollTo({
        left: offset,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div className="pt-50">
      {/* Tabs Indicator */}
      <div
        ref={scrollContainerRef}
        className="mb-5 flex scrollbar-hidden overflow-x-auto"
      >
        {tabs.map((tab, index) => (
          <div key={index} className="shrink-0 px-10">
            <button
              // `tab-${index}` is not a Tailwind class — it is the hook
              // `document.querySelector('.tab-N')` uses above to scroll the
              // active tab into view. Tailwind correctly generates no CSS for
              // it, which is the point.
              // oxlint-disable-next-line tailwindcss/no-dynamic-classes
              className={`tab-${index} py-35 shrink-0 rounded-sm px-10 text-md font-semibold transition-all duration-300 hover:bg-brand ${
                currentTab === index
                  ? 'border-r-2 border-b-2 border-text bg-brand text-text'
                  : 'bg-brand-2 text-text-cta'
              }`}
              onClick={() => handleTabClick(index)}
            >
              {tab}
            </button>
          </div>
        ))}
      </div>

      {/* Carousel Content */}
      <div className="relative">
        <div className="flex py-20 transition-opacity duration-500">
          {children.map((child, index) =>
            currentTab === index ? (
              <div
                key={index}
                className={`w-full shrink-0 transition-opacity duration-500 ${
                  currentTab === index ? 'opacity-100' : 'absolute opacity-0'
                }`}
              >
                {child}
              </div>
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
};

export { Carousel };
