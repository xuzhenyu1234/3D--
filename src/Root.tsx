import {Composition} from 'remotion';
import {ConePendulum} from './ConePendulum';
import type React from 'react';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ConePendulum"
      component={ConePendulum}
      durationInFrames={420}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
