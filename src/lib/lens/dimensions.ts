import * as m from '@/paraglide/messages'
export interface LensColumn {
  key: string
  label: string
  // level 为 1-5 的强弱刻度，text 原样显示
  type: 'level' | 'text'
}

export interface LensOption {
  id: string
  // R2 对象 key 或以 / 开头的站内图片路径；未填写时显示占位图
  image?: string
  label: string
  promptEn: string
  promptZh: string
  specs: Readonly<Record<string, number | string>>
  summary: string
  traits: readonly string[]
}

export interface LensDimension {
  baseline: readonly string[]
  columns: readonly LensColumn[]
  compareId: string
  defaultId: string
  description: string
  key: string
  label: string
  note?: string
  options: readonly LensOption[]
  tips: readonly string[]
}

export const LENS_DIMENSIONS = [
  {
    get baseline() {
      return [
        m.dimensions_same_subject_and_pose(),
        m.dimensions_turned_toward_the_camera(),
        m.dimensions_same_head_size_in_frame(),
        m.dimensions_eye_level_camera(),
        m.dimensions_focus_on_near_eye(),
        m.dimensions_old_street_lined_with_ginkgo_trees(),
        m.dimensions_golden_hour_backlight(),
        'f/2.8',
      ]
    },
    columns: [
      {
        key: 'fov',
        get label() {
          return m.dimensions_diagonal_field_of_view()
        },
        type: 'text',
      },
      {
        key: 'distance',
        get label() {
          return m.dimensions_camera_distance()
        },
        type: 'text',
      },
      {
        key: 'distortion',
        get label() {
          return m.dimensions_perspective_distortion()
        },
        type: 'level',
      },
      {
        key: 'compression',
        get label() {
          return m.dimensions_background_compression()
        },
        type: 'level',
      },
    ],
    compareId: '24mm',
    defaultId: '85mm',
    get description() {
      return m.dimensions_to_keep_the_head_the_same_size_move_closer()
    },
    key: 'focal',
    get label() {
      return m.dimensions_focal_length()
    },
    get note() {
      return m.dimensions_angles_assume_uncropped_full_frame_distanc()
    },
    options: [
      {
        id: '16mm',
        image: 'portraitbase/lens/focal-16mm-423df763.webp',
        label: '16mm',
        promptEn:
          '16mm ultra-wide lens, shot from very close, strong perspective distortion',
        promptZh: '16mm 超广角镜头，贴近面部拍摄，近大远小的透视明显',
        specs: {
          compression: 1,
          distance: '0.2 m',
          distortion: 5,
          fov: '107°',
        },
        get summary() {
          return m.dimensions_at_close_range_the_nose_is_much_larger_rel()
        },
        get traits() {
          return [
            m.dimensions_ultra_wide_view(),
            m.dimensions_exaggerated_perspective(),
            m.dimensions_stretched_edges(),
          ]
        },
      },
      {
        id: '24mm',
        image: 'portraitbase/lens/focal-24mm-b1aa98df.webp',
        label: '24mm',
        promptEn: '24mm wide-angle lens, environmental portrait, shot up close',
        promptZh: '24mm 广角镜头，近距离拍摄环境人像',
        specs: { compression: 1, distance: '0.3 m', distortion: 4, fov: '84°' },
        get summary() {
          return m.dimensions_the_nose_still_projects_less_than_at_16_mm()
        },
        get traits() {
          return [
            m.dimensions_strong_environmental_context(),
            m.dimensions_deep_perspective(),
            m.dimensions_slight_distortion(),
          ]
        },
      },
      {
        id: '35mm',
        image: 'portraitbase/lens/focal-35mm-14535452.webp',
        label: '35mm',
        promptEn: '35mm lens, documentary style portrait',
        promptZh: '35mm 镜头，纪实风格人像',
        specs: { compression: 2, distance: '0.5 m', distortion: 3, fov: '63°' },
        get summary() {
          return m.dimensions_a_documentary_view_balances_subject_and_su()
        },
        get traits() {
          return [
            m.dimensions_documentary_feel(),
            m.dimensions_subject_and_setting(),
          ]
        },
      },
      {
        id: '50mm',
        image: 'portraitbase/lens/focal-50mm-21a38aa8.webp',
        label: '50mm',
        promptEn: '50mm lens, natural perspective',
        promptZh: '50mm 标准镜头，自然透视',
        specs: { compression: 2, distance: '0.7 m', distortion: 2, fov: '47°' },
        get summary() {
          return m.dimensions_natural_nose_to_cheek_proportions_distant_()
        },
        get traits() {
          return [
            m.dimensions_eye_like_view(),
            m.dimensions_natural_proportions(),
          ]
        },
      },
      {
        id: '85mm',
        image: 'portraitbase/lens/focal-85mm-7aff4f61.webp',
        label: '85mm',
        promptEn: '85mm portrait lens, flattering perspective',
        promptZh: '85mm 人像镜头，五官比例自然',
        specs: { compression: 3, distance: '1.2 m', distortion: 1, fov: '29°' },
        get summary() {
          return m.dimensions_the_nose_no_longer_dominates_only_a_narrow()
        },
        get traits() {
          return [
            m.dimensions_classic_portrait(),
            m.dimensions_natural_proportions(),
            m.dimensions_background_compression(),
          ]
        },
      },
      {
        id: '135mm',
        image: 'portraitbase/lens/focal-135mm-6f29d1c8.webp',
        label: '135mm',
        promptEn: '135mm telephoto lens, compressed background',
        promptZh: '135mm 长焦镜头，背景呈现空间压缩感',
        specs: { compression: 4, distance: '1.9 m', distortion: 1, fov: '18°' },
        get summary() {
          return m.dimensions_less_apparent_depth_between_nose_cheeks_an()
        },
        get traits() {
          return [
            m.dimensions_flatter_face(),
            m.dimensions_background_compression(),
            m.dimensions_simple_frame(),
          ]
        },
      },
      {
        id: '200mm',
        image: 'portraitbase/lens/focal-200mm-ae2c4e03.webp',
        label: '200mm',
        promptEn:
          '200mm telephoto lens, shot from far away, heavily compressed background',
        promptZh: '200mm 长焦镜头，远距离拍摄，背景压缩感强烈',
        specs: { compression: 5, distance: '2.8 m', distortion: 1, fov: '12°' },
        get summary() {
          return m.dimensions_facial_perspective_is_close_to_135_mm_the_()
        },
        get traits() {
          return [
            m.dimensions_strong_compression(),
            m.dimensions_candid_feel(),
            m.dimensions_background_color_blocks(),
          ]
        },
      },
    ],
    get tips() {
      return [
        m.dimensions_perspective_depends_on_shooting_distance_s(),
        m.dimensions_compare_nose_width_against_cheeks_then_dis(),
        m.dimensions_keep_framing_fixed_to_compare_perspective_(),
      ]
    },
  },
  {
    get baseline() {
      return [
        m.dimensions_same_subject(),
        m.dimensions_half_length_framing(),
        '85mm',
        m.dimensions_focus_on_the_nearest_eye(),
        m.dimensions_street_lights_at_night(),
      ]
    },
    columns: [
      {
        key: 'dof',
        get label() {
          return m.dimensions_depth_of_field()
        },
        type: 'text',
      },
      {
        key: 'stops',
        get label() {
          return m.dimensions_light_relative_to_f_1_2()
        },
        type: 'text',
      },
      {
        key: 'blur',
        get label() {
          return m.dimensions_background_blur()
        },
        type: 'level',
      },
    ],
    compareId: 'f8',
    defaultId: 'f1.8',
    get description() {
      return m.dimensions_a_wider_aperture_smaller_f_number_gives_sh()
    },
    key: 'aperture',
    get label() {
      return m.dimensions_aperture()
    },
    get note() {
      return m.dimensions_estimated_for_full_frame_85_mm_2_m_focus_d()
    },
    options: [
      {
        id: 'f1.2',
        label: 'f/1.2',
        promptEn: 'f/1.2, razor-thin depth of field, creamy bokeh',
        promptZh: 'f/1.2，极浅景深，奶油般柔滑的焦外光斑',
        specs: {
          blur: 5,
          get dof() {
            return m.dimensions_about_4_cm()
          },
          get stops() {
            return m.dimensions_baseline()
          },
        },
        get summary() {
          return m.dimensions_a_very_thin_focus_zone_keeps_eyelashes_sha()
        },
        get traits() {
          return [
            m.dimensions_very_shallow_depth(),
            m.dimensions_creamy_bokeh(),
            m.dimensions_dreamlike(),
          ]
        },
      },
      {
        id: 'f1.8',
        label: 'f/1.8',
        promptEn: 'f/1.8, shallow depth of field, soft bokeh',
        promptZh: 'f/1.8，浅景深，柔和的焦外光斑',
        specs: {
          blur: 4,
          get dof() {
            return m.dimensions_about_6_cm()
          },
          get stops() {
            return m.dimensions_1_2_stops()
          },
        },
        get summary() {
          return m.dimensions_a_classic_wide_aperture_portrait_sharp_fac()
        },
        get traits() {
          return [
            m.dimensions_shallow_depth(),
            m.dimensions_subject_isolation(),
          ]
        },
      },
      {
        id: 'f2.8',
        label: 'f/2.8',
        promptEn: 'f/2.8, moderately shallow depth of field',
        promptZh: 'f/2.8，景深较浅',
        specs: {
          blur: 3,
          get dof() {
            return m.dimensions_about_9_cm()
          },
          get stops() {
            return m.dimensions_2_4_stops()
          },
        },
        get summary() {
          return m.dimensions_the_whole_face_is_sharp_background_outline()
        },
        get traits() {
          return [
            m.dimensions_full_face_sharp(),
            m.dimensions_recognizable_background(),
          ]
        },
      },
      {
        id: 'f4',
        label: 'f/4',
        promptEn: 'f/4, moderate depth of field',
        promptZh: 'f/4，中等景深',
        specs: {
          blur: 2,
          get dof() {
            return m.dimensions_about_13_cm()
          },
          get stops() {
            return m.dimensions_3_5_stops()
          },
        },
        get summary() {
          return m.dimensions_the_subject_stays_sharp_with_mild_backgrou()
        },
        get traits() {
          return [
            m.dimensions_moderate_depth(),
            m.dimensions_readable_setting(),
          ]
        },
      },
      {
        id: 'f8',
        label: 'f/8',
        promptEn: 'f/8, deep focus, background in focus',
        promptZh: 'f/8，大景深，背景也清晰',
        specs: {
          blur: 1,
          get dof() {
            return m.dimensions_about_26_cm()
          },
          get stops() {
            return m.dimensions_5_5_stops()
          },
        },
        get summary() {
          return m.dimensions_both_subject_and_surroundings_are_sharp_us()
        },
        get traits() {
          return [
            m.dimensions_deep_depth(),
            m.dimensions_subject_and_background_sharp(),
          ]
        },
      },
      {
        id: 'f16',
        label: 'f/16',
        promptEn: 'f/16, everything sharp, starburst light sources',
        promptZh: 'f/16，前后景均清晰，点光源呈现星芒',
        specs: {
          blur: 1,
          get dof() {
            return m.dimensions_about_52_cm()
          },
          get stops() {
            return m.dimensions_7_5_stops()
          },
        },
        get summary() {
          return m.dimensions_foreground_and_background_are_sharp_and_po()
        },
        get traits() {
          return [m.dimensions_deep_focus(), m.dimensions_starbursts()]
        },
      },
    ],
    get tips() {
      return [
        m.dimensions_describe_the_result_as_well_as_the_f_numbe(),
        m.dimensions_a_plain_background_hides_aperture_differen(),
        m.dimensions_avoid_conflicting_settings_in_the_builder_(),
      ]
    },
  },
  {
    get baseline() {
      return [
        m.dimensions_same_subject(),
        m.dimensions_half_length_three_quarter_profile(),
        '85mm f/1.4',
        m.dimensions_handheld_bouquet_in_foreground(),
        m.dimensions_street_background(),
      ]
    },
    columns: [
      {
        key: 'plane',
        get label() {
          return m.dimensions_focus_plane()
        },
        type: 'text',
      },
      {
        key: 'guide',
        get label() {
          return m.dimensions_visual_emphasis()
        },
        type: 'text',
      },
      {
        key: 'use',
        get label() {
          return m.dimensions_best_use()
        },
        type: 'text',
      },
    ],
    compareId: 'background',
    defaultId: 'near-eye',
    get description() {
      return m.dimensions_with_shallow_depth_of_field_focus_placemen()
    },
    key: 'focus',
    get label() {
      return m.dimensions_focus()
    },
    options: [
      {
        id: 'near-eye',
        get label() {
          return m.dimensions_nearest_eye()
        },
        promptEn: 'sharp focus on the nearest eye, shallow depth of field',
        promptZh: '对焦离镜头最近的眼睛，眼部锐利，浅景深',
        specs: {
          get guide() {
            return m.dimensions_gaze()
          },
          get plane() {
            return m.dimensions_near_eye()
          },
          get use() {
            return m.dimensions_standard_portrait()
          },
        },
        get summary() {
          return m.dimensions_the_classic_portrait_approach_a_sharp_near()
        },
        get traits() {
          return [m.dimensions_standard_portrait(), m.dimensions_sharp_eyes()]
        },
      },
      {
        id: 'far-eye',
        get label() {
          return m.dimensions_far_eye()
        },
        promptEn: 'focus on the far eye, near eye slightly soft',
        promptZh: '对焦远侧眼睛，近侧眼睛轻微虚化',
        specs: {
          get guide() {
            return m.dimensions_uneven_balance()
          },
          get plane() {
            return m.dimensions_far_eye()
          },
          get use() {
            return m.dimensions_counterexample()
          },
        },
        get summary() {
          return m.dimensions_the_near_eye_is_slightly_out_of_focus_maki()
        },
        get traits() {
          return [
            m.dimensions_counterexample(),
            m.dimensions_slightly_out_of_focus(),
          ]
        },
      },
      {
        id: 'foreground',
        get label() {
          return m.dimensions_foreground_prop()
        },
        promptEn:
          "focus on the flowers in the foreground, subject's face softly blurred",
        promptZh: '对焦前景花束，人物面部柔和虚化',
        specs: {
          get guide() {
            return m.dimensions_prop()
          },
          get plane() {
            return m.dimensions_foreground_bouquet()
          },
          get use() {
            return m.dimensions_storytelling_product()
          },
        },
        get summary() {
          return m.dimensions_focus_on_the_bouquet_softens_the_face_and_()
        },
        get traits() {
          return [m.dimensions_narrative_feel(), m.dimensions_prop_emphasis()]
        },
      },
      {
        id: 'background',
        get label() {
          return m.dimensions_background()
        },
        promptEn: 'focus on the background, subject out of focus in foreground',
        promptZh: '对焦背景，前景人物失焦',
        specs: {
          get guide() {
            return m.dimensions_setting()
          },
          get plane() {
            return m.dimensions_background_street()
          },
          get use() {
            return m.dimensions_mood_and_atmosphere()
          },
        },
        get summary() {
          return m.dimensions_the_figure_becomes_a_soft_silhouette_in_th()
        },
        get traits() {
          return [m.dimensions_moody(), m.dimensions_environment_led()]
        },
      },
      {
        id: 'soft',
        get label() {
          return m.dimensions_deliberate_defocus()
        },
        promptEn: 'slightly out of focus, missed focus, candid snapshot',
        promptZh: '轻微跑焦，随手抓拍感',
        specs: {
          get guide() {
            return m.dimensions_overall_mood()
          },
          get plane() {
            return m.dimensions_no_defined_focal_point()
          },
          get use() {
            return m.dimensions_film_snapshot()
          },
        },
        get summary() {
          return m.dimensions_slight_overall_defocus_gives_a_casual_film()
        },
        get traits() {
          return [m.dimensions_snapshot(), m.dimensions_film_look()]
        },
      },
    ],
    get tips() {
      return [
        m.dimensions_use_shallow_depth_of_field_to_compare_focu(),
        m.dimensions_for_a_blurred_leafy_foreground_specify_sho(),
      ]
    },
  },
] as const satisfies readonly LensDimension[]

export function findDimension(key: string | undefined): LensDimension {
  return (
    LENS_DIMENSIONS.find((dimension) => dimension.key === key) ??
    LENS_DIMENSIONS[0]
  )
}

export function findOption(
  dimension: LensDimension,
  id: string | undefined,
  fallbackId: string = dimension.defaultId
): LensOption {
  return (
    dimension.options.find((option) => option.id === id) ??
    dimension.options.find((option) => option.id === fallbackId) ??
    dimension.options[0]
  )
}

export function imageKey(dimension: string, option: string): string {
  return `${dimension}:${option}`
}
