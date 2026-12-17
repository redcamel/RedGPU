/**
 * [KO] 격자 구조의 텍스처를 이용한 2D 및 3D 스프라이트 시트 애니메이션 시스템을 제공합니다.
 * [EN] Provides a 2D and 3D sprite sheet animation system using grid-structured textures.
 * @packageDocumentation
 */
import * as CoreSpriteSheet from "./core";
import SpriteSheet2D from "./spriteSheet2D/SpriteSheet2D";
import SpriteSheet3D from "./spriteSheet3D/SpriteSheet3D";
import SpriteSheetInfo, { SpriteSheetInfoOptions } from "./SpriteSheetInfo";
export { SpriteSheet2D, SpriteSheet3D, SpriteSheetInfo, CoreSpriteSheet };
export type { SpriteSheetInfoOptions };
