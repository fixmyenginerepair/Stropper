import { Image } from '@/components/ui/image';

// Full-width plate between the category grid and the latest additions.
const INTERLUDE_IMAGE =
  'https://media.base44.com/images/public/6aef7ea3490a3928d32a4982/c4c7a672558f0225c38826098111516e_generated_image.png';

export default function ArchiveInterlude() {
  return (
    <section
      data-no-zoom
      className="relative h-[200px] overflow-hidden bg-navy sm:h-[320px] lg:h-[400px]"
    >
      <Image
        src={INTERLUDE_IMAGE}
        alt="Antique razor blade sharpeners, a carborundum hone and a leather strop laid out on dark walnut beside a period trade catalogue"
        className="h-full w-full object-cover"
        fittingType="fill"
      />
    </section>
  );
}