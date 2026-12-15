import HaberSayfasi from '../../../haber/[id]/page';
import HaberModalKapsayici from '../../../../components/HaberModalKapsayici';

export default function HaberModalSayfasi({ params, searchParams }) {
  return (
    <HaberModalKapsayici>
      <HaberSayfasi params={params} searchParams={searchParams} modal />
    </HaberModalKapsayici>
  );
}
