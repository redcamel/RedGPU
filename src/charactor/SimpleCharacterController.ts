import {mat4} from "gl-matrix";
import RedGPUContext from "../context/RedGPUContext";
import RedGPUObject from "../base/RedGPUObject";
import Mesh from "../display/mesh/Mesh";
import Object3DContainer from "../display/mesh/core/Object3DContainer";
import ACamera from "../camera/core/ACamera";
import AController from "../camera/core/AController";
import PerspectiveCamera from "../camera/camera/PerspectiveCamera";
import View3D from "../display/view/View3D";
import validatePositiveNumberRange from "../runtimeChecker/validateFunc/validatePositiveNumberRange";
import validateUintRange from "../runtimeChecker/validateFunc/validateUintRange";
import {CapsuleCollisionResult, resolveCapsuleBVHCollision} from "./core/resolveCapsuleBVHCollision";
import DrawDebuggerCharacterController from "./core/DrawDebuggerCharacterController";

const isAnyKeyPressed = (keyboardKeyBuffer: Record<string, boolean>, keys: readonly string[]): boolean => {
    for (let i = 0, len = keys.length; i < len; i++) {
        if (keyboardKeyBuffer[keys[i]]) return true;
    }
    return false;
};

const hasParentNode = (node: Object3DContainer): node is Object3DContainer & {
    parent?: Object3DContainer
} => 'parent' in node;

const isSelfOrDescendant = (candidate: Object3DContainer, root: Object3DContainer): boolean => {
    let curr: Object3DContainer | undefined = candidate;
    while (curr) {
        if (curr === root) return true;
        curr = hasParentNode(curr) ? curr.parent : undefined;
    }
    return false;
};

const createEmptyCollisionResult = (): CapsuleCollisionResult => ({
    collided: false,
    hitFloor: false,
    hitWall: false,
    hitCeiling: false,
    segAX: 0,
    segAY: 0,
    segAZ: 0,
    segBX: 0,
    segBY: 0,
    segBZ: 0,
    maxWallContactY: -Infinity,
});

/**
 * [KO] `SimpleCharacterController`의 키보드 입력 매핑 규격 인터페이스입니다.
 * [EN] Keyboard input mapping specification interface for `SimpleCharacterController`.
 *
 * @category Controller
 */
export interface CharacterKeyMap {
    /**
     * [KO] 전진 이동 키 목록
     * [EN] Keys for moving forward
     */
    moveForward?: string[];
    /**
     * [KO] 후진 이동 키 목록
     * [EN] Keys for moving backward
     */
    moveBackward?: string[];
    /**
     * [KO] 좌측 횡이동 키 목록
     * [EN] Keys for strafing left
     */
    strafeLeft?: string[];
    /**
     * [KO] 우측 횡이동 키 목록
     * [EN] Keys for strafing right
     */
    strafeRight?: string[];
    /**
     * [KO] 좌회전 키 목록
     * [EN] Keys for turning left
     */
    turnLeft?: string[];
    /**
     * [KO] 우회전 키 목록
     * [EN] Keys for turning right
     */
    turnRight?: string[];
    /**
     * [KO] 점프 키 목록
     * [EN] Keys for jumping
     */
    jump?: string[];
    /**
     * [KO] 달리기 키 목록
     * [EN] Keys for running
     */
    run?: string[];
}

/**
 * [KO] `SimpleCharacterController`의 초기화 옵션 인터페이스입니다.
 * [EN] Initialization options interface for `SimpleCharacterController`.
 *
 * @category Controller
 */
export interface SimpleCharacterControllerOptions {
    /**
     * [KO] 기본 이동 속도 (기본값: `5.0`)
     * [EN] Default movement speed (default: `5.0`)
     */
    speed?: number;
    /**
     * [KO] 달리기 이동 속도 (기본값: `speed * 2`)
     * [EN] Running movement speed (default: `speed * 2`)
     */
    runSpeed?: number;
    /**
     * [KO] 회전 보간 속도 (기본값: `8.0`)
     * [EN] Rotation interpolation speed (default: `8.0`)
     */
    rotationSpeed?: number;
    /**
     * [KO] 중력 가속도 (기본값: `9.8`)
     * [EN] Gravity acceleration (default: `9.8`)
     */
    gravity?: number;
    /**
     * [KO] 점프 초기 속도 (기본값: `5.0`)
     * [EN] Initial jump velocity (default: `5.0`)
     */
    jumpForce?: number;
    /**
     * [KO] 기준 바닥 Y축 높이 (기본값: `0.0`)
     * [EN] Base floor Y-axis height (default: `0.0`)
     */
    floorHeight?: number;
    /**
     * [KO] 키보드 조작 활성화 여부 (기본값: `true`)
     * [EN] Whether keyboard control is enabled (default: `true`)
     */
    useKeyboard?: boolean;
    /**
     * [KO] 3D 모델의 기본 회전 오프셋 각도 (단위: 도, 기본값: `0.0`)
     * [EN] Default rotation offset angle of the 3D model in degrees (default: `0.0`)
     */
    modelRotationOffset?: number;
    /**
     * [KO] 캐릭터 회전을 카메라 수평 방향(Yaw)에 항상 일치시킬지 여부 (기본값: `false`)
     * [EN] Whether to always align character rotation with camera yaw (default: `false`)
     */
    useControllerRotationYaw?: boolean;
    /**
     * [KO] 이동 방향으로 캐릭터 회전을 자동 정렬할지 여부 (기본값: `true`)
     * [EN] Whether to automatically orient character rotation toward the movement direction (default: `true`)
     */
    orientRotationToMovement?: boolean;
    /**
     * [KO] 지면 안착 시 추가로 적용할 수직 오프셋 (기본값: `0.0`)
     * [EN] Additional vertical offset applied when grounded (default: `0.0`)
     */
    floorOffset?: number;
    /**
     * [KO] 특정 `(x, z)` 좌표의 동적 지면 높이를 반환하는 콜백 함수
     * [EN] Callback function returning the dynamic floor height at `(x, z)` coordinates
     */
    getFloorHeight?: (x: number, z: number) => number;
    /**
     * [KO] 사용자 정의 키보드 입력 매핑
     * [EN] Custom keyboard input mapping
     */
    keyMap?: CharacterKeyMap;
    /**
     * [KO] `GeometryBVH` 3D 캡슐 충돌 대상으로 등록할 초기 콜라이더 목록 (`Mesh`, `Group3D`, `Scene` 모두 허용)
     * [EN] Initial collider targets (`Mesh`, `Group3D`, or `Scene`) for `GeometryBVH` 3D capsule collision
     */
    colliders?: Object3DContainer[];
    /**
     * [KO] 캡슐 충돌 반지름 (기본값: `0.35`, `>= 0.01`)
     * [EN] Capsule collision radius (default: `0.35`, `>= 0.01`)
     */
    capsuleRadius?: number;
    /**
     * [KO] 캡슐 전체 높이 (기본값: `1.8`, `>= capsuleRadius * 2`)
     * [EN] Total capsule height (default: `1.8`, `>= capsuleRadius * 2`)
     */
    capsuleHeight?: number;
    /**
     * [KO] `targetMesh.y`에서 캡슐 바닥까지의 상대 오프셋 (발바닥 피벗 glTF: `0.0`, 높이 `1.0` 중심 피벗 Box: `-0.5`, 기본값: `0.0`)
     * [EN] Relative Y offset from `targetMesh.y` to capsule bottom (foot-pivot glTF: `0.0`, unit center-pivot Box: `-0.5`, default: `0.0`)
     */
    capsuleBottomOffset?: number;
    /**
     * [KO] 걸어 올라갈 수 있는 최대 경사 각도 (도 단위, 기본값: `45`, 범위 `0 ~ 89`)
     * [EN] Maximum walkable slope angle in degrees (default: `45`, range `0 ~ 89`)
     */
    maxSlopeAngle?: number;
    /**
     * [KO] 계단 자동 올라타기(Step-Up) 허용 높이 (기본값: `0.35`, `>= 0`)
     * [EN] Maximum auto step-up height for stairs (default: `0.35`, `>= 0`)
     */
    stepHeight?: number;
    /**
     * [KO] 프레임당 충돌 해소 서브스텝 횟수 (기본값: `4`, 범위 `1 ~ 8`)
     * [EN] Collision resolution sub-steps per frame (default: `4`, range `1 ~ 8`)
     */
    collisionSubSteps?: number;
    /**
     * [KO] 캡슐 충돌체 와이어프레임 디버거 활성화 여부 (기본값: `false`)
     * [EN] Whether to enable the capsule collider wireframe debugger (default: `false`)
     */
    enableDebugger?: boolean;
}

/**
 * [KO] 3D 캐릭터의 키보드 기반 이동, 회전 보간, 점프, 중력 및 선택적 `GeometryBVH` 3D 캡슐 충돌을 제어하는 컨트롤러 클래스입니다.
 * [EN] Controller class that handles keyboard-based movement, rotation interpolation, jumping, gravity, and optional `GeometryBVH` 3D capsule collision for a 3D character.
 *
 * [KO] 콜라이더를 등록하지 않으면 기존 `floorHeight` / `getFloorHeight` 경로로 `0 ms` 오버헤드 동작하며, `addCollider()`로 3D 메시/그룹/씬을 등록하면 벽 슬라이딩·경사면·계단 Step-Up·다층 구조·천장 충돌을 지원합니다.
 * [EN] Runs with `0 ms` overhead on the legacy `floorHeight` / `getFloorHeight` path when no colliders are registered, and supports wall sliding, slopes, stair step-up, multi-floor structures, and ceiling collision when colliders are added via `addCollider()`.
 *
 * ### Example
 * ```typescript
 * const controller = new RedGPU.Charactor.SimpleCharacterController(
 *     redGPUContext,
 *     characterMesh,
 *     view.camera,
 *     { speed: 5.0, runSpeed: 10.0, jumpForce: 5.0 }
 * );
 * controller.addCollider(levelGroup);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/character/bvhCharacterController/"></iframe>
 *
 * @see [Keyboard Character Control example](/RedGPU/examples/3d/character/keyboardCharacterControl/)
 * @see [BVH Character Controller example](/RedGPU/examples/3d/character/bvhCharacterController/)
 * @see [Lake Character Walking example](/RedGPU/examples/3d/water/lake/characterWalking/)
 * @category Controller
 */
class SimpleCharacterController extends RedGPUObject {
    /**
     * [KO] 기본 이동 속도
     * [EN] Default movement speed
     */
    public speed: number;
    /**
     * [KO] 달리기 이동 속도
     * [EN] Running movement speed
     */
    public runSpeed: number;
    /**
     * [KO] 회전 보간 속도
     * [EN] Rotation interpolation speed
     */
    public rotationSpeed: number;
    /**
     * [KO] 중력 가속도
     * [EN] Gravity acceleration
     */
    public gravity: number;
    /**
     * [KO] 점프 초기 속도
     * [EN] Initial jump velocity
     */
    public jumpForce: number;
    /**
     * [KO] 기준 바닥 Y축 높이
     * [EN] Base floor Y-axis height
     */
    public floorHeight: number;
    /**
     * [KO] 지면 안착 시 추가로 적용할 수직 오프셋 (기본값: `0.0`)
     * [EN] Additional vertical offset applied when grounded (default: `0.0`)
     */
    public floorOffset: number = 0.0;
    /**
     * [KO] 키보드 조작 활성화 여부
     * [EN] Whether keyboard control is enabled
     */
    public useKeyboard: boolean;
    /**
     * [KO] 3D 모델의 기본 회전 오프셋 각도 (단위: 도)
     * [EN] Default rotation offset angle of the 3D model in degrees
     */
    public modelRotationOffset: number;
    /**
     * [KO] 캐릭터 회전을 카메라 수평 방향(Yaw)에 항상 일치시킬지 여부
     * [EN] Whether to always align character rotation with camera yaw
     */
    public useControllerRotationYaw: boolean;
    /**
     * [KO] 이동 방향으로 캐릭터 회전을 자동 정렬할지 여부
     * [EN] Whether to automatically orient character rotation toward the movement direction
     */
    public orientRotationToMovement: boolean;
    /**
     * [KO] 특정 `(x, z)` 좌표의 동적 지면 높이를 반환하는 콜백 함수
     * [EN] Callback function returning the dynamic floor height at `(x, z)` coordinates
     */
    public getFloorHeight: ((x: number, z: number) => number) | null = null;
    /**
     * [KO] 키보드 입력 매핑 설정 객체
     * [EN] Keyboard input mapping configuration object
     */
    public keyMap: Required<CharacterKeyMap>;

    #targetMesh: Mesh;
    #camera: ACamera | AController;
    #isMoving: boolean = false;
    #isRunning: boolean = false;
    #velocityY: number = 0;
    #isGrounded: boolean = true;
    #lastUpdateTime: number = -1;
    #currentDeltaTime: number = 0;

    // BVH 3D 캡슐 충돌 상태 및 Zero-GC 재사용 버퍼
    #colliders: Mesh[] = [];
    #capsuleRadius: number = 0.35;
    #capsuleHeight: number = 1.8;
    #capsuleBottomOffset: number = 0.0;
    #maxSlopeAngle: number = 45;
    #stepHeight: number = 0.35;
    #collisionSubSteps: number = 4;

    #moveDX: number = 0;
    #moveDZ: number = 0;
    #lastHitWall: boolean = false;
    #enableDebugger: boolean = false;
    #drawDebugger: DrawDebuggerCharacterController | null = null;
    #collisionResult: CapsuleCollisionResult = createEmptyCollisionResult();
    #stepCollisionResult: CapsuleCollisionResult = createEmptyCollisionResult();
    #snapCollisionResult: CapsuleCollisionResult = createEmptyCollisionResult();

    /**
     * [KO] `SimpleCharacterController` 인스턴스를 생성합니다.
     * [EN] Creates an instance of `SimpleCharacterController`.
     *
     * ### Example
     * ```typescript
     * const controller = new RedGPU.Charactor.SimpleCharacterController(
     *     redGPUContext,
     *     characterMesh,
     *     view.camera,
     *     { speed: 5.0, jumpForce: 5.0 }
     * );
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param targetMesh -
     * [KO] 제어할 대상 캐릭터 메시
     * [EN] Target character mesh to control
     * @param camera -
     * [KO] 이동 방향 기준이 되는 카메라 인스턴스
     * [EN] Camera instance used as the movement direction reference
     * @param options -
     * [KO] 캐릭터 컨트롤러 초기화 옵션
     * [EN] Character controller initialization options
     */
    constructor(
        redGPUContext: RedGPUContext,
        targetMesh: Mesh,
        camera: ACamera | AController,
        options: SimpleCharacterControllerOptions = {}
    ) {
        super(redGPUContext);

        if (!targetMesh) throw new Error("SimpleCharacterController: targetMesh is required.");
        if (!camera) throw new Error("SimpleCharacterController: camera is required.");

        this.#targetMesh = targetMesh;
        this.#camera = camera;

        this.speed = options.speed ?? 5.0;
        this.runSpeed = options.runSpeed ?? (this.speed * 2);
        this.rotationSpeed = options.rotationSpeed ?? 8.0;
        this.gravity = options.gravity ?? 9.8;
        this.jumpForce = options.jumpForce ?? 5.0;
        this.floorHeight = options.floorHeight ?? 0.0;
        this.floorOffset = options.floorOffset ?? 0.0;
        this.getFloorHeight = options.getFloorHeight ?? null;
        this.useKeyboard = options.useKeyboard ?? true;
        this.modelRotationOffset = options.modelRotationOffset ?? 0.0;
        this.useControllerRotationYaw = options.useControllerRotationYaw ?? false;
        this.orientRotationToMovement = options.orientRotationToMovement ?? true;

        if (options.capsuleRadius !== undefined) this.capsuleRadius = options.capsuleRadius;
        if (options.capsuleHeight !== undefined) this.capsuleHeight = options.capsuleHeight;
        if (options.capsuleBottomOffset !== undefined) this.capsuleBottomOffset = options.capsuleBottomOffset;
        if (options.maxSlopeAngle !== undefined) this.maxSlopeAngle = options.maxSlopeAngle;
        if (options.stepHeight !== undefined) this.stepHeight = options.stepHeight;
        if (options.collisionSubSteps !== undefined) this.collisionSubSteps = options.collisionSubSteps;
        if (options.enableDebugger !== undefined) this.#enableDebugger = Boolean(options.enableDebugger);

        this.#targetMesh.rotationY += this.modelRotationOffset;

        this.keyMap = {
            moveForward: options.keyMap?.moveForward ?? ['w', 'W', 'arrowup', 'ArrowUp'],
            moveBackward: options.keyMap?.moveBackward ?? ['s', 'S', 'arrowdown', 'ArrowDown'],
            strafeLeft: options.keyMap?.strafeLeft ?? ['a', 'A', 'arrowleft', 'ArrowLeft'],
            strafeRight: options.keyMap?.strafeRight ?? ['d', 'D', 'arrowright', 'ArrowRight'],
            turnLeft: options.keyMap?.turnLeft ?? ['q', 'Q'],
            turnRight: options.keyMap?.turnRight ?? ['e', 'E'],
            jump: options.keyMap?.jump ?? [' '],
            run: options.keyMap?.run ?? ['shift', 'Shift']
        };

        if (options.colliders) {
            for (let i = 0, len = options.colliders.length; i < len; i++) {
                this.addCollider(options.colliders[i]);
            }
        }
    }

    /**
     * [KO] 제어 중인 대상 캐릭터 메시를 반환하거나 설정합니다.
     * [EN] Returns or sets the controlled target character mesh.
     *
     * @returns
     * [KO] 제어 대상 캐릭터 `Mesh`
     * [EN] Controlled target character `Mesh`
     */
    get targetMesh(): Mesh {
        return this.#targetMesh;
    }

    set targetMesh(value: Mesh) {
        if (!value) throw new Error("SimpleCharacterController: targetMesh cannot be null or undefined");
        this.#targetMesh = value;
    }

    /**
     * [KO] 이동 방향 기준이 되는 카메라를 반환하거나 설정합니다.
     * [EN] Returns or sets the reference camera for movement direction.
     *
     * @returns
     * [KO] 기준 `ACamera` 또는 `AController`
     * [EN] Reference `ACamera` or `AController`
     */
    get camera(): ACamera | AController {
        return this.#camera;
    }

    set camera(value: ACamera | AController) {
        if (!value) throw new Error("SimpleCharacterController: camera cannot be null or undefined");
        this.#camera = value;
    }

    /**
     * [KO] 캐릭터가 현재 이동 중인지 여부를 반환합니다.
     * [EN] Returns whether the character is currently moving.
     *
     * @returns
     * [KO] 이동 중 여부
     * [EN] Whether the character is moving
     */
    get isMoving(): boolean {
        return this.#isMoving;
    }

    /**
     * [KO] 캐릭터가 현재 달리기 중인지 여부를 반환합니다.
     * [EN] Returns whether the character is currently running.
     *
     * @returns
     * [KO] 달리기 중 여부
     * [EN] Whether the character is running
     */
    get isRunning(): boolean {
        return this.#isRunning;
    }

    /**
     * [KO] 캐릭터가 지면에 닿아 있는지 여부를 반환합니다.
     * [EN] Returns whether the character is on the ground.
     *
     * @returns
     * [KO] 지면 접촉 여부
     * [EN] Whether the character is grounded
     */
    get isGrounded(): boolean {
        return this.#isGrounded;
    }

    /**
     * [KO] 캡슐 충돌 반지름을 가져오거나 설정합니다. (`>= 0.01`)
     * [EN] Gets or sets the capsule collision radius (`>= 0.01`).
     *
     * @returns
     * [KO] 캡슐 반지름 (기본값: `0.35`)
     * [EN] Capsule radius (default: `0.35`)
     */
    get capsuleRadius(): number {
        return this.#capsuleRadius;
    }

    set capsuleRadius(value: number) {
        validatePositiveNumberRange(value, 0.01);
        this.#capsuleRadius = value;
        if (this.#capsuleHeight < value * 2) {
            this.#capsuleHeight = value * 2;
        }
    }

    /**
     * [KO] 캡슐 전체 높이를 가져오거나 설정합니다. (`>= capsuleRadius * 2`)
     * [EN] Gets or sets the total capsule height (`>= capsuleRadius * 2`).
     *
     * @returns
     * [KO] 캡슐 전체 높이 (기본값: `1.8`)
     * [EN] Total capsule height (default: `1.8`)
     */
    get capsuleHeight(): number {
        return this.#capsuleHeight;
    }

    set capsuleHeight(value: number) {
        validatePositiveNumberRange(value, this.#capsuleRadius * 2);
        this.#capsuleHeight = value;
    }

    /**
     * [KO] `targetMesh.y`에서 캡슐 바닥까지의 상대 오프셋을 가져오거나 설정합니다.
     * [EN] Gets or sets the relative Y offset from `targetMesh.y` to the capsule bottom.
     *
     * @returns
     * [KO] 캡슐 바닥 상대 Y 오프셋 (기본값: `0.0`)
     * [EN] Relative Y offset to capsule bottom (default: `0.0`)
     */
    get capsuleBottomOffset(): number {
        return this.#capsuleBottomOffset;
    }

    set capsuleBottomOffset(value: number) {
        if (typeof value !== 'number' || !Number.isFinite(value)) {
            throw new Error("SimpleCharacterController: capsuleBottomOffset must be a finite number.");
        }
        this.#capsuleBottomOffset = value;
    }

    /**
     * [KO] 걸어 올라갈 수 있는 최대 경사 각도(도, `0 ~ 89`)를 가져오거나 설정합니다.
     * [EN] Gets or sets the maximum walkable slope angle in degrees (`0 ~ 89`).
     *
     * @returns
     * [KO] 최대 경사 각도 (도 단위, 기본값: `45`)
     * [EN] Maximum slope angle in degrees (default: `45`)
     */
    get maxSlopeAngle(): number {
        return this.#maxSlopeAngle;
    }

    set maxSlopeAngle(value: number) {
        validatePositiveNumberRange(value, 0, 89);
        this.#maxSlopeAngle = value;
    }

    /**
     * [KO] 계단 자동 올라타기(Step-Up) 허용 높이(`>= 0`)를 가져오거나 설정합니다.
     * [EN] Gets or sets the maximum auto step-up height (`>= 0`).
     *
     * @returns
     * [KO] 계단 Step-Up 허용 높이 (기본값: `0.35`)
     * [EN] Maximum auto step-up height (default: `0.35`)
     */
    get stepHeight(): number {
        return this.#stepHeight;
    }

    set stepHeight(value: number) {
        validatePositiveNumberRange(value, 0);
        this.#stepHeight = value;
    }

    /**
     * [KO] 프레임당 충돌 해소 서브스텝 횟수(`1 ~ 8`)를 가져오거나 설정합니다.
     * [EN] Gets or sets the number of collision resolution sub-steps per frame (`1 ~ 8`).
     *
     * @returns
     * [KO] 프레임당 충돌 해소 서브스텝 수 (기본값: `4`)
     * [EN] Collision resolution sub-steps per frame (default: `4`)
     */
    get collisionSubSteps(): number {
        return this.#collisionSubSteps;
    }

    set collisionSubSteps(value: number) {
        validateUintRange(value, 1, 8);
        this.#collisionSubSteps = value;
    }

    /**
     * [KO] 현재 등록된 `GeometryBVH` 충돌 대상 메시 목록(읽기 전용)을 반환합니다.
     * [EN] Returns the read-only list of currently registered `GeometryBVH` collider meshes.
     *
     * @returns
     * [KO] 등록된 콜라이더 `Mesh` 배열 (`readonly Mesh[]`)
     * [EN] Registered collider `Mesh` array (`readonly Mesh[]`)
     */
    get colliders(): readonly Mesh[] {
        return this.#colliders;
    }

    /**
     * [KO] 캡슐 충돌체 와이어프레임 디버거 활성화 여부를 가져오거나 설정합니다. (기본값: `false`)
     * [EN] Gets or sets whether the capsule collider wireframe debugger is enabled (default: `false`).
     *
     * @returns
     * [KO] 디버거 활성화 여부
     * [EN] Whether the debugger is enabled
     */
    get enableDebugger(): boolean {
        return this.#enableDebugger;
    }

    set enableDebugger(value: boolean) {
        this.#enableDebugger = Boolean(value);
        if (!this.#enableDebugger && this.#drawDebugger?.debugMesh) {
            this.#drawDebugger.debugMesh.visible = false;
        }
    }

    /**
     * [KO] 내장 캡슐 디버거(`DrawDebuggerCharacterController`) 인스턴스를 반환합니다. (`enableDebugger = true` 후 첫 `update()` 시 지연 생성)
     * [EN] Returns the built-in capsule debugger (`DrawDebuggerCharacterController`) instance (lazily created on first `update()` when `enableDebugger = true`).
     *
     * @returns
     * [KO] `DrawDebuggerCharacterController` 인스턴스 또는 `null`
     * [EN] `DrawDebuggerCharacterController` instance or `null`
     */
    get drawDebugger(): DrawDebuggerCharacterController | null {
        return this.#drawDebugger;
    }

    /**
     * [KO] `GeometryBVH` 3D 캡슐 충돌 대상을 등록합니다. `Scene` 또는 `Group3D`를 전달하면 하위 `Mesh`를 재귀 수집하며, 캐릭터 본인(`targetMesh`) 및 하위 자식은 자동 제외됩니다.
     * [EN] Registers a `GeometryBVH` 3D capsule collider target (`Mesh`, `Group3D`, or `Scene`). Automatically excludes `targetMesh` and its descendants, and computes BVH if missing.
     *
     * @param target -
     * [KO] 충돌 대상으로 등록할 `Mesh`, `Group3D` 또는 `Scene` 컨테이너
     * [EN] `Mesh`, `Group3D`, or `Scene` container to register as a collider
     * @param recursive -
     * [KO] 하위 자식 노드를 재귀적으로 등록할지 여부 (기본값: `true`)
     * [EN] Whether to recursively register descendant nodes (default: `true`)
     */
    addCollider(target: Object3DContainer, recursive: boolean = true): void {
        if (!target) return;
        if (isSelfOrDescendant(target, this.#targetMesh)) return;
        if (this.#drawDebugger?.debugMesh && target === this.#drawDebugger.debugMesh) return;

        if (target instanceof Mesh) {
            if (this.#colliders.indexOf(target) === -1) {
                const geometry = target.geometry;
                if (geometry && !geometry.bvh) {
                    geometry.computeBVH();
                }
                this.#colliders.push(target);
            }
        }

        if (recursive && target.children) {
            const children = target.children;
            for (let i = 0, len = children.length; i < len; i++) {
                this.addCollider(children[i], true);
            }
        }
    }

    /**
     * [KO] 등록된 `GeometryBVH` 충돌 대상을 해제합니다.
     * [EN] Unregisters a `GeometryBVH` collider target.
     *
     * @param target -
     * [KO] 등록 해제할 `Mesh`, `Group3D` 또는 `Scene` 컨테이너
     * [EN] `Mesh`, `Group3D`, or `Scene` container to unregister
     * @param recursive -
     * [KO] 하위 자식 노드를 재귀적으로 해제할지 여부 (기본값: `true`)
     * [EN] Whether to recursively unregister descendant nodes (default: `true`)
     */
    removeCollider(target: Object3DContainer, recursive: boolean = true): void {
        if (!target) return;
        if (target instanceof Mesh) {
            const idx = this.#colliders.indexOf(target);
            if (idx !== -1) {
                this.#colliders.splice(idx, 1);
            }
        }
        if (recursive && target.children) {
            const children = target.children;
            for (let i = 0, len = children.length; i < len; i++) {
                this.removeCollider(children[i], true);
            }
        }
    }

    /**
     * [KO] 등록된 모든 `GeometryBVH` 충돌 대상을 제거합니다.
     * [EN] Clears all registered `GeometryBVH` collider targets.
     */
    clearColliders(): void {
        this.#colliders.length = 0;
    }

    /**
     * [KO] 컨트롤러의 콜라이더 목록과 내장 디버거 GPU 리소스를 정리합니다.
     * [EN] Releases collider references and destroys the built-in debugger GPU resources.
     */
    destroy(): void {
        this.#colliders.length = 0;
        if (this.#drawDebugger) {
            this.#drawDebugger.destroy();
            this.#drawDebugger = null;
        }
    }

    /**
     * [KO] 매 프레임 캐릭터의 이동, 회전, 지면 고도 동기화, 중력 및 BVH 3D 충돌을 갱신합니다.
     * [EN] Updates character movement, rotation, floor height synchronization, gravity, and BVH 3D collision each frame.
     *
     * ### Example
     * ```typescript
     * controller.update(view, timestamp);
     * ```
     *
     * @param view -
     * [KO] 현재 렌더링 중인 `View3D` 인스턴스
     * [EN] Currently rendering `View3D` instance
     * @param time -
     * [KO] 현재 렌더 루프 타임스탬프 (단위: ms)
     * [EN] Current render loop timestamp in milliseconds
     */
    public update(view: View3D, time: number): void {
        if (!this.#targetMesh) return;

        if (this.#lastUpdateTime !== time) {
            this.#currentDeltaTime = this.#lastUpdateTime === -1 ? 0 : (time - this.#lastUpdateTime) / 1000;
            this.#lastUpdateTime = time;
        }

        const dt = Math.min(this.#currentDeltaTime, 0.1);

        this.#computeMovementAndRotation(view, dt);

        if (this.#colliders.length === 0) {
            // 기존 경로 100% 보존 (0 ms / 0 B 오버헤드)
            this.#lastHitWall = false;
            this.#targetMesh.x += this.#moveDX;
            this.#targetMesh.z += this.#moveDZ;

            if (this.getFloorHeight) {
                const newFloor = this.getFloorHeight(this.#targetMesh.x, this.#targetMesh.z);
                if (typeof newFloor === 'number' && Number.isFinite(newFloor)) {
                    this.floorHeight = newFloor + this.floorOffset;
                }
            }

            if (this.#targetMesh.rotationX !== 0) this.#targetMesh.rotationX = 0;
            if (this.#targetMesh.rotationZ !== 0) this.#targetMesh.rotationZ = 0;

            this.#updateGravityLegacy(view, dt);
        } else {
            if (this.#targetMesh.rotationX !== 0) this.#targetMesh.rotationX = 0;
            if (this.#targetMesh.rotationZ !== 0) this.#targetMesh.rotationZ = 0;

            this.#updateWithBVHCollision(view, dt);
        }

        if (this.#enableDebugger && view.scene) {
            if (!this.#drawDebugger) {
                this.#drawDebugger = new DrawDebuggerCharacterController(this.redGPUContext);
            }
            this.#drawDebugger.sync(
                view.scene,
                true,
                this.#targetMesh.x,
                this.#targetMesh.y + this.#capsuleBottomOffset,
                this.#targetMesh.z,
                this.#capsuleRadius,
                this.#capsuleHeight,
                this.#isGrounded,
                this.#lastHitWall
            );
        } else if (this.#drawDebugger && view.scene) {
            this.#drawDebugger.sync(
                view.scene,
                false,
                0, 0, 0,
                this.#capsuleRadius,
                this.#capsuleHeight,
                this.#isGrounded,
                false
            );
        }
    }

    #computeMovementAndRotation(view: View3D, dt: number): void {
        this.#moveDX = 0;
        this.#moveDZ = 0;

        if (!this.useKeyboard) {
            this.#isMoving = false;
            this.#isRunning = false;
            return;
        }

        const keyboardKeyBuffer = view.redGPUContext.keyboardKeyBuffer;
        if (!keyboardKeyBuffer) {
            this.#isMoving = false;
            this.#isRunning = false;
            return;
        }

        const actualCamera = this.#camera instanceof AController ? this.#camera.camera : this.#camera;
        const hasCamera = actualCamera instanceof PerspectiveCamera;

        let cameraYawDeg = 0;
        const viewMatrix: mat4 | null = hasCamera ? actualCamera.viewMatrix : null;
        if (viewMatrix) {
            let camForwardX = -viewMatrix[2];
            let camForwardZ = -viewMatrix[10];
            const lenF = Math.sqrt(camForwardX * camForwardX + camForwardZ * camForwardZ);
            if (lenF > 0.0001) {
                camForwardX /= lenF;
                camForwardZ /= lenF;
            } else {
                camForwardX = 0;
                camForwardZ = -1;
            }

            const cameraYawRad = Math.atan2(-camForwardX, -camForwardZ);
            cameraYawDeg = cameraYawRad * (180 / Math.PI);
        }

        const turnInput = (isAnyKeyPressed(keyboardKeyBuffer, this.keyMap.turnLeft) ? 1 : 0) -
            (isAnyKeyPressed(keyboardKeyBuffer, this.keyMap.turnRight) ? 1 : 0);
        if (turnInput !== 0) {
            this.#targetMesh.rotationY += turnInput * this.rotationSpeed * 10 * dt;
        }

        if (this.useControllerRotationYaw && hasCamera && viewMatrix) {
            const desiredRotationY = cameraYawDeg - this.modelRotationOffset;
            let diff = (desiredRotationY - this.#targetMesh.rotationY) % 360;
            if (diff > 180) diff -= 360;
            if (diff < -180) diff += 360;

            const factor = 1 - Math.exp(-this.rotationSpeed * dt);
            this.#targetMesh.rotationY += diff * factor;
        }

        const forwardInput = (isAnyKeyPressed(keyboardKeyBuffer, this.keyMap.moveForward) ? 1 : 0) -
            (isAnyKeyPressed(keyboardKeyBuffer, this.keyMap.moveBackward) ? 1 : 0);
        const rightInput = (isAnyKeyPressed(keyboardKeyBuffer, this.keyMap.strafeRight) ? 1 : 0) -
            (isAnyKeyPressed(keyboardKeyBuffer, this.keyMap.strafeLeft) ? 1 : 0);

        this.#isMoving = (forwardInput !== 0 || rightInput !== 0);
        this.#isRunning = this.#isMoving && isAnyKeyPressed(keyboardKeyBuffer, this.keyMap.run);

        if (!this.#isMoving) return;

        let moveX = 0;
        let moveZ = 0;

        if (hasCamera && viewMatrix && (this.orientRotationToMovement || this.useControllerRotationYaw)) {
            let camForwardX = -viewMatrix[2];
            let camForwardZ = -viewMatrix[10];
            const lenF = Math.sqrt(camForwardX * camForwardX + camForwardZ * camForwardZ);
            if (lenF > 0.0001) {
                camForwardX /= lenF;
                camForwardZ /= lenF;
            } else {
                camForwardX = 0;
                camForwardZ = -1;
            }

            let camRightX = viewMatrix[0];
            let camRightZ = viewMatrix[8];
            const lenR = Math.sqrt(camRightX * camRightX + camRightZ * camRightZ);
            if (lenR > 0.0001) {
                camRightX /= lenR;
                camRightZ /= lenR;
            } else {
                camRightX = 1;
                camRightZ = 0;
            }

            moveX = (camForwardX * forwardInput) + (camRightX * rightInput);
            moveZ = (camForwardZ * forwardInput) + (camRightZ * rightInput);
        } else {
            const yawAngle = (this.#targetMesh.rotationY + this.modelRotationOffset) * (Math.PI / 180);
            const fx = -Math.sin(yawAngle);
            const fz = -Math.cos(yawAngle);
            const rx = Math.cos(yawAngle);
            const rz = -Math.sin(yawAngle);

            moveX = (fx * forwardInput) + (rx * rightInput);
            moveZ = (fz * forwardInput) + (rz * rightInput);
        }

        const moveLen = Math.sqrt(moveX * moveX + moveZ * moveZ);
        if (moveLen > 0) {
            const currentSpeed = this.#isRunning ? this.runSpeed : this.speed;
            this.#moveDX = (moveX / moveLen) * currentSpeed * dt;
            this.#moveDZ = (moveZ / moveLen) * currentSpeed * dt;

            if (!this.useControllerRotationYaw && this.orientRotationToMovement) {
                const targetYawRad = Math.atan2(-moveX, -moveZ);
                const targetYawDeg = targetYawRad * (180 / Math.PI);
                const desiredRotationY = targetYawDeg - this.modelRotationOffset;

                let diff = (desiredRotationY - this.#targetMesh.rotationY) % 360;
                if (diff > 180) diff -= 360;
                if (diff < -180) diff += 360;

                const factor = 1 - Math.exp(-this.rotationSpeed * dt);
                this.#targetMesh.rotationY += diff * factor;
            }
        }
    }

    #updateGravityLegacy(view: View3D, dt: number): void {
        const keyboardKeyBuffer = view.redGPUContext.keyboardKeyBuffer;
        if (!keyboardKeyBuffer) return;

        const hasJumpKey = isAnyKeyPressed(keyboardKeyBuffer, this.keyMap.jump);
        if (this.useKeyboard && hasJumpKey && this.#isGrounded) {
            this.#velocityY = this.jumpForce;
            this.#isGrounded = false;
        }

        if (!this.#isGrounded) {
            this.#velocityY -= this.gravity * dt;
        }

        this.#targetMesh.y += this.#velocityY * dt;

        if (this.#targetMesh.y <= this.floorHeight) {
            this.#targetMesh.y = this.floorHeight;
            this.#velocityY = 0;
            this.#isGrounded = true;
        } else if (this.#isGrounded) {
            this.#targetMesh.y = this.floorHeight;
            this.#velocityY = 0;
        } else if (this.#velocityY <= 0) {
            this.#isGrounded = false;
        }
    }

    #updateWithBVHCollision(view: View3D, dt: number): void {
        const keyboardKeyBuffer = view.redGPUContext.keyboardKeyBuffer;
        const wasGrounded = this.#isGrounded;
        let jumpedThisFrame = false;

        if (keyboardKeyBuffer && this.useKeyboard && this.#isGrounded && isAnyKeyPressed(keyboardKeyBuffer, this.keyMap.jump)) {
            this.#velocityY = this.jumpForce;
            this.#isGrounded = false;
            jumpedThisFrame = true;
        }

        const subSteps = this.#collisionSubSteps;
        const subDt = dt / subSteps;
        const subDX = this.#moveDX / subSteps;
        const subDZ = this.#moveDZ / subSteps;

        const radius = this.#capsuleRadius;
        const segLen = Math.max(0, this.#capsuleHeight - radius * 2);
        const bottomOffset = this.#capsuleBottomOffset;
        const maxSlope = this.#maxSlopeAngle;
        const stepH = this.#stepHeight;
        const colliders = this.#colliders;
        const res = this.#collisionResult;
        const stepRes = this.#stepCollisionResult;
        const snapRes = this.#snapCollisionResult;

        let posX = this.#targetMesh.x;
        let posY = this.#targetMesh.y;
        let posZ = this.#targetMesh.z;

        let anyHitFloor = false;
        let anyHitWall = false;
        let anyHitCeiling = false;

        for (let s = 0; s < subSteps; s++) {
            this.#velocityY -= this.gravity * subDt;
            const subDY = this.#velocityY * subDt;

            const prevX = posX;
            const prevY = posY;
            const prevZ = posZ;
            const prevBottomY = prevY + bottomOffset;
            const prevCenterY = prevBottomY + radius + segLen * 0.5;

            const nextX = prevX + subDX;
            const nextY = prevY + subDY;
            const nextZ = prevZ + subDZ;
            const nextBottomY = nextY + bottomOffset;

            resolveCapsuleBVHCollision(
                colliders,
                nextX, nextBottomY + radius, nextZ,
                nextX, nextBottomY + radius + segLen, nextZ,
                prevX, prevCenterY, prevZ,
                radius,
                maxSlope,
                res
            );

            let resolvedX = res.segAX;
            let resolvedY = res.segAY - radius - bottomOffset;
            let resolvedZ = res.segAZ;
            let stepHitFloor = res.hitFloor;
            let stepHitCeiling = res.hitCeiling;

            // 2단계 계단 자동 올라타기 (Step-Up: 실제 밟을 수 있는 계단 윗면이 존재할 때만 상승 허용)
            if (
                res.hitWall &&
                stepH > 0 &&
                (subDX !== 0 || subDZ !== 0) &&
                res.maxWallContactY > -Infinity &&
                res.maxWallContactY - prevBottomY <= stepH + 0.01
            ) {
                const targetStepY = Math.min(prevBottomY + stepH, Math.max(prevBottomY, res.maxWallContactY) + 0.02);
                // 1) 계단 윗면 높이로 상승 + 수평 전진 시도 (수직 기둥/높은 벽이면 여기서도 hitWall 발생 → 즉시 기각)
                resolveCapsuleBVHCollision(
                    colliders,
                    nextX, targetStepY + radius, nextZ,
                    nextX, targetStepY + radius + segLen, nextZ,
                    prevX, targetStepY + radius + segLen * 0.5, prevZ,
                    radius,
                    maxSlope,
                    stepRes
                );

                if (!stepRes.hitWall && !stepRes.hitCeiling) {
                    const stepMovedSq =
                        (stepRes.segAX - prevX) * (stepRes.segAX - prevX) +
                        (stepRes.segAZ - prevZ) * (stepRes.segAZ - prevZ);
                    const baseMovedSq =
                        (resolvedX - prevX) * (resolvedX - prevX) +
                        (resolvedZ - prevZ) * (resolvedZ - prevZ);

                    if (stepMovedSq > baseMovedSq + 1e-6) {
                        // 2) 이동 방향 앞쪽(계단 턱 안쪽)에서 소형 반지름 하강 프로브로 실제 밟을 수 있는 계단 윗면(hitFloor) 확정
                        const probeRadius = Math.min(radius * 0.25, 0.06);
                        const subMoveLen = Math.sqrt(subDX * subDX + subDZ * subDZ);
                        const advance = radius + probeRadius + 0.02;
                        const probeX = stepRes.segAX + (subMoveLen > 1e-6 ? (subDX / subMoveLen) * advance : 0);
                        const probeZ = stepRes.segAZ + (subMoveLen > 1e-6 ? (subDZ / subMoveLen) * advance : 0);
                        const probeBottomY = targetStepY - 0.04;
                        resolveCapsuleBVHCollision(
                            colliders,
                            probeX, probeBottomY + probeRadius, probeZ,
                            probeX, probeBottomY + probeRadius + segLen, probeZ,
                            probeX, targetStepY + probeRadius + segLen * 0.5, probeZ,
                            probeRadius,
                            maxSlope,
                            snapRes
                        );

                        const landedBottomY = snapRes.segAY - probeRadius;
                        if (
                            snapRes.hitFloor &&
                            landedBottomY > prevBottomY - 0.01 &&
                            landedBottomY <= prevBottomY + stepH + 0.03
                        ) {
                            resolvedX = stepRes.segAX;
                            resolvedY = landedBottomY - bottomOffset;
                            resolvedZ = stepRes.segAZ;
                            stepHitFloor = true;
                        }
                    }
                }
            }

            posX = resolvedX;
            posY = resolvedY;
            posZ = resolvedZ;

            if (stepHitFloor) {
                anyHitFloor = true;
                if (this.#velocityY < 0) this.#velocityY = 0;
            }
            if (res.hitWall && !stepHitFloor) {
                anyHitWall = true;
            }
            if (stepHitCeiling) {
                anyHitCeiling = true;
                if (this.#velocityY > 0) this.#velocityY = 0;
            }
        }

        // 경사로 하강 시 지면 밀착 프로브 (Ground Snapping)
        if (wasGrounded && !jumpedThisFrame && !anyHitFloor && this.#velocityY <= 0) {
            const snapDist = Math.min(stepH > 0 ? stepH : 0.25, 0.25);
            const curBottomY = posY + bottomOffset;
            const probeBottomY = curBottomY - snapDist;
            resolveCapsuleBVHCollision(
                colliders,
                posX, probeBottomY + radius, posZ,
                posX, probeBottomY + radius + segLen, posZ,
                posX, curBottomY + radius + segLen * 0.5, posZ,
                radius,
                maxSlope,
                snapRes
            );
            if (snapRes.hitFloor && !snapRes.hitWall) {
                posX = snapRes.segAX;
                posY = snapRes.segAY - radius - bottomOffset;
                posZ = snapRes.segAZ;
                anyHitFloor = true;
                this.#velocityY = 0;
            }
        }

        // Landscape 등 2D getFloorHeight 동시 병행 하한 클램프
        if (this.getFloorHeight) {
            const newFloor = this.getFloorHeight(posX, posZ);
            if (typeof newFloor === 'number' && Number.isFinite(newFloor)) {
                const terrainFloor = newFloor + this.floorOffset;
                this.floorHeight = terrainFloor;
                if (posY <= terrainFloor) {
                    posY = terrainFloor;
                    this.#velocityY = 0;
                    anyHitFloor = true;
                }
            }
        }

        this.#targetMesh.x = posX;
        this.#targetMesh.y = posY;
        this.#targetMesh.z = posZ;
        this.#isGrounded = anyHitFloor;
        this.#lastHitWall = anyHitWall;
        if (anyHitCeiling && this.#velocityY > 0) {
            this.#velocityY = 0;
        }
    }
}

Object.freeze(SimpleCharacterController);
export default SimpleCharacterController;
