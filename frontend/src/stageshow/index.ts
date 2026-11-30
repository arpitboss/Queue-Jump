"use client";

// Core stage, script & responsive layout primitives
export { Stage } from './stage'
export { useLook } from './looks'
export { useReducedMotion } from './reduced-motion'
export { inset, box, between, contains } from './measure'
export type { StageProps, Play, LookTokens } from './stage'
export type { Act, Script } from './act'
export type { Point, Rect, Target } from './measure'
export type { CursorKind, CursorStyle } from './cursor'
export type { Theme, Palette, Fidelity, Layout } from './looks'
export type { KeysAt } from './keys'

// Frames & code viewer
export { Window, Bar, Text, Prompt, Caret } from './window'
export type { WindowProps, BarProps, TextProps, PromptProps } from './window'
export { Code } from './code'
export type { CodeLine } from './code'

// Motion primitives
export { Connector, Count, Swap, States } from './motion'
export type { ConnectorProps, CountProps } from './motion'
export { EASE, bezier, css as easeCss } from './ease'
export type { EaseName, Bezier } from './ease'

// UI primitives
export { Avatar, Icon, Meter } from './parts'
export type { AvatarProps, IconName } from './parts'
export { Badge } from './controls'
