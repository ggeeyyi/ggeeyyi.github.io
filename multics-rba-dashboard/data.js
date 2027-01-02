/* Multics · 实测数据与实验设计。Stage C 各轨道的 live_results 在回填前保持 null。 */
window.MULTICS_DATA = {
  "meta": {
    "project": "Multics_extension",
    "title": "Multics 深度交互解读",
    "subtitle": "理解多视角视频生成，复核 H20-3e 加速与科学诊断，检视五项后续实验设计",
    "sealed_head": "7a8878bda07d90bb0dfd29827df5d41d0b0c3dac",
    "sealed_head_short": "7a8878b",
    "stage_a_runtime_base": "bd76f6b35b2315ad00b61e7fe75a1ebf3b168885",
    "stage_a_runtime_short": "bd76f6b",
    "repo_remote": "Private Multics_extension Repository",
    "hardware": "NVIDIA H20-3e (141 GiB HBM3e, 148 TFLOPS BF16 Tensor Core, PyTorch 2.8.0+cu128, Triton 3.4.0)",
    "generated_date": "2027-01-02",
    "cluster_active_pods": 0,
    "sealed_files_count": 1306,
    "modules_count": 4,
    "ue5_locks_pass": "54/54",
    "eval_backend_pass": "79/79",
    "cpu_gloo_tests_pass": "357/357",
    "gpu_stage_a_workers_pass": "7/7"
  },
  "overview": {
    "hero_kpis": [
      {
        "id": "p4_speedup",
        "category": "stage_a",
        "label": "四人训练加速 · P4-w21",
        "value": "1.370× / 1.465×",
        "sub": "无损 18.33 s / 全栈 17.15 s，基线 25.11 s",
        "detail": "8× H20-3e，30 层模型。A-B-A 漂移 0.013%。开启可选的 2B 后，峰值分配显存从 122.38 降至 109.65 GiB。",
        "accent": "cyan",
        "badge": "Stage A"
      },
      {
        "id": "p10_speedup",
        "category": "stage_a",
        "label": "十人训练加速 · P10-w21",
        "value": "1.238× / 1.368×",
        "sub": "无损 53.61 s / 全栈 48.53 s，基线 66.39 s",
        "detail": "最快无损档为 c26/s22，最快全栈档为 c22/s22。另选 c30/s0 低显存档，分配显存从 80.67 降至 30.69 GiB。A-B-A 漂移 0.638%。",
        "accent": "indigo",
        "badge": "Stage A"
      },
      {
        "id": "infer_speedup",
        "category": "stage_a",
        "label": "50 步推理加速",
        "value": "1.76× – 1.78×",
        "sub": "无损 N0 省 9.71 GiB，N1 合批解码",
        "detail": "v47 四人模型在 first100 上生成 400 段视频，Tier B2 通过 7 项冻结评测。另测 2B 时，GeoKPM 下降 2.38 个百分点，默认关闭。",
        "accent": "emerald",
        "badge": "Tier B2"
      },
      {
        "id": "distill_speedup",
        "category": "stage_a",
        "label": "蒸馏加速 / 显存降幅",
        "value": "1.505× / -41.9%",
        "sub": "极速档 277.1 → 184.0 s，低显存档 35.69 GiB",
        "detail": "Self-Forcing 训练中，C1 优先缩短周期，C2 用 CPU 存快照。两项最佳值来自不同设置。Gate 3 偏差 0.066σ，54/54 项 GPU 测试通过。",
        "accent": "violet",
        "badge": "Tier B3"
      },
      {
        "id": "val90r_ruler",
        "category": "stage_b",
        "label": "无训练重叠的评测集",
        "value": "90 回合 / 81 场",
        "sub": "val90r 覆盖 5 张地图、100 行记录",
        "detail": "审计 173 份 CSV，发现旧评测集 first100 与 v47 训练集都包含对局 2391949。新清单按整场比赛排除训练对局。",
        "accent": "amber",
        "badge": "Track 3A"
      },
      {
        "id": "ue5_sampson",
        "category": "stage_b",
        "label": "UE5 对极误差降幅",
        "value": "29.6×",
        "sub": "中位误差 15.47 → 0.523 px，3C 为 partial",
        "detail": "镜头校准后，真值视频的 GeoKPM 按视角对平均提高 27.38 个百分点。两款模型的比较还受到训练量与时间窗的影响。",
        "accent": "rose",
        "badge": "Track 3C"
      }
    ],
    "timeline": [
      {
        "stage": "Stage 1 (N0)",
        "commit": "b4ce86c",
        "category": "stage_a",
        "title": "先保证关闭开关时结果如初",
        "highlights": "加速按需开启。修复干净上下文与玩家位置编码，加入层次增量记忆原型。",
        "status": "sealed"
      },
      {
        "stage": "Tier B (B1/B2/B3)",
        "commit": "386d2e6",
        "category": "stage_a",
        "title": "训练、推理和蒸馏分别提速",
        "highlights": "训练 1.107×，掩码构建 74×，推理 1.76×，蒸馏 1.505×。151/151 项 GPU 回归测试通过。",
        "status": "sealed"
      },
      {
        "stage": "Stage A (2A+2B+2C)",
        "commit": "7a8878b",
        "category": "stage_a",
        "title": "八卡分担长序列计算",
        "highlights": "分片与稀疏算子让四人、十人训练分别加速 1.370× 和 1.238×。可选 2B 另有精度风险。",
        "status": "sealed"
      },
      {
        "stage": "Stage B (3A/3B/3C)",
        "commit": "RO @ 7a8878b",
        "category": "stage_b",
        "title": "先校准评测，再看生成质量",
        "highlights": "3A 冻结 val90r。3B 仅有一场独立比赛，结论为 INCONCLUSIVE_OR_OTHER_MECHANISM。3C 修正镜头标定，验收为 partial。",
        "status": "verified"
      },
      {
        "stage": "Stage C (C1–C4B)",
        "commit": "RO @ 7a8878b",
        "category": "stage_c",
        "title": "用五组对照验证原因",
        "highlights": "复核基线，拆分精度影响，测试少步生成、长程记忆和十人共现适应。等待 H20 实测。",
        "status": "active"
      }
    ],
    "summary_items": [
      {
        "id": "s1",
        "stage": "Stage A",
        "track": "2A+2C",
        "title": "P4-w21 无损训练",
        "metric": "1.370× (18.33s)",
        "verdict": "PASS",
        "note": "SP=4, c0s0, 122.4 GiB, Loss0 1.379550 vs 1.379563"
      },
      {
        "id": "s2",
        "stage": "Stage A",
        "track": "2A+2B+2C",
        "title": "P4-w21 全栈 (+FP32 RoPE)",
        "metric": "1.465× (17.15s)",
        "verdict": "PASS (N2)",
        "note": "109.65 GiB，比 2A+2C 省 12.73 GiB。2B 默认关闭，待 C2 验证。"
      },
      {
        "id": "s3",
        "stage": "Stage A",
        "track": "2A+2C / +2B",
        "title": "P10-w21 多档加速与显存压缩",
        "metric": "1.238× / 1.368×",
        "verdict": "PASS",
        "note": "c30/s0 从 80.67 降至 30.69 GiB。全栈 c22/s22 每步 48.53 s。"
      },
      {
        "id": "s4",
        "stage": "Stage A",
        "track": "2C Kernel",
        "title": "64×64 Triton 块稀疏 FA2 Roofline",
        "metric": "134–138 / 148 TFLOPS",
        "verdict": "PASS",
        "note": "达到 H20-3e 峰值的 91–93%。P10-w21 比基线 Flex 快 2.29×。"
      },
      {
        "id": "s5",
        "stage": "Stage A",
        "track": "Tier B2",
        "title": "50步推理 paged_plan + 批 CFG",
        "metric": "1.76× N0 / 1.78× N1",
        "verdict": "PASS",
        "note": "N0 分配显存 50.03 GiB，节省 9.71 GiB。400 段视频通过冻结评测。"
      },
      {
        "id": "s6",
        "stage": "Stage A",
        "track": "Track 2B",
        "title": "零样本开启 FP32 RoPE 的几何告警",
        "metric": "GeoKPM -2.38 pp",
        "verdict": "CAND_TOL_WARN",
        "note": "54.174% → 51.796%，保留 WAN_FP32_ROPE=0，C2 将分开检验两种机制。"
      },
      {
        "id": "s7",
        "stage": "Stage A",
        "track": "Tier B3",
        "title": "Self-Forcing 蒸馏加速 + CPU 快照",
        "metric": "1.505× / -41.9% VRAM",
        "verdict": "PASS",
        "note": "C1 从 277.1 降至 184.0 s。C2 用时 185.6 s，分配 35.69 GiB。Gate 3 偏差 0.066σ。"
      },
      {
        "id": "s8",
        "stage": "Stage B",
        "track": "Track 3A",
        "title": "173 CSV 泄漏审计与 val90r 冻结",
        "metric": "90 回合 / 81 场独立对局",
        "verdict": "PASS",
        "note": "first100 与训练集共享对局 2391949。跨卡复测子集中 1.04B 个 RGB 像素 100% bit_exact。"
      },
      {
        "id": "s9",
        "stage": "Stage B",
        "track": "Track 3B",
        "title": "动态遮挡门控与四人转十人诊断",
        "metric": "V25 0.7923 / 仅位姿 0.8030",
        "verdict": "INCONCLUSIVE_OR_OTHER_MECHANISM",
        "note": "2391951，de_ancient，n=1，Holm p=1.0。v47 已采样全部 10 个顶点，局内结果仅供探索。"
      },
      {
        "id": "s10",
        "stage": "Stage B",
        "track": "Track 3C",
        "title": "UE5 双视场角校准与 N4 长程实验",
        "metric": "Sampson 误差降至 1/29.6",
        "verdict": "partial",
        "note": "真值 GeoKPM 提高 27.38 pp。Batch-2 校准失败，N4 仅有一场独立对局，18/18 个 γ 停在 -4.000。"
      },
      {
        "id": "s11",
        "stage": "Stage C",
        "track": "C1–C4B",
        "title": "五项因果实验设计",
        "metric": "5 项待验证",
        "verdict": "DESIGNED",
        "note": "C1 基线+相机、C2 2×2 恢复、C3 4/8步前沿、C4A 暖启动、C4B P10 适应"
      }
    ]
  },
  "stage_a": {
    "p4_w21_aba": {
      "seq_len": 37632,
      "base_mean_ms": 25114.31,
      "a0_ms": 25116,
      "a1_ms": 25112.61,
      "drift_pct": 0.013,
      "arms": [
        {
          "id": "p4_base",
          "label": "ZeRO-1 基线 (c30/s0)",
          "tag": "Baseline",
          "dp": 8,
          "sp": 1,
          "fwd_ms": 5961.18,
          "bwd_ms": 19111.35,
          "opt_ms": 114.13,
          "total_ms": 25114.31,
          "speedup": 1,
          "alloc_gib": 55.84,
          "reserved_gib": 69.66,
          "loss0": 1.379563,
          "status": "PASS"
        },
        {
          "id": "p4_lossless",
          "label": "无损栈 2A+2C (SP=4, c0/s0)",
          "tag": "Lossless",
          "dp": 2,
          "sp": 4,
          "fwd_ms": 5907.79,
          "bwd_ms": 12326.7,
          "opt_ms": 95.65,
          "total_ms": 18329.06,
          "speedup": 1.37,
          "alloc_gib": 122.38,
          "reserved_gib": 126.77,
          "loss0": 1.37955,
          "status": "PASS"
        },
        {
          "id": "p4_full",
          "label": "全栈 2A+2B+2C (SP=4, c0/s0)",
          "tag": "Full Stack (+2B)",
          "dp": 2,
          "sp": 4,
          "fwd_ms": 5413.66,
          "bwd_ms": 11640.97,
          "opt_ms": 93.33,
          "total_ms": 17145.69,
          "speedup": 1.465,
          "alloc_gib": 109.65,
          "reserved_gib": 114.31,
          "loss0": 1.37953,
          "status": "PASS"
        }
      ],
      "vram_2b_saving_gib": 12.73,
      "a0_loss0": 1.379565,
      "a1_loss0": 1.379561
    },
    "p10_w21_aba": {
      "seq_len": 93492,
      "seq_pad": 93568,
      "base_mean_ms": 66385.9,
      "a0_ms": 66174.13,
      "a1_ms": 66597.66,
      "drift_pct": 0.638,
      "arms": [
        {
          "id": "p10_base",
          "label": "ZeRO-1 基线 (c30/s0)",
          "tag": "Baseline",
          "fwd_ms": 15880.59,
          "bwd_ms": 50489.16,
          "opt_ms": 114.43,
          "total_ms": 66385.9,
          "speedup": 1,
          "alloc_gib": 80.67,
          "reserved_gib": 96.82,
          "loss0": 1.380277,
          "status": "PASS"
        },
        {
          "id": "p10_b1a",
          "label": "无损 2A+2C (c30/s0 低显存)",
          "tag": "Lossless",
          "fwd_ms": 14316.95,
          "bwd_ms": 44323.17,
          "opt_ms": 96.81,
          "total_ms": 58745.5,
          "speedup": 1.13,
          "alloc_gib": 30.69,
          "reserved_gib": 33.33,
          "loss0": 1.380272,
          "status": "PASS"
        },
        {
          "id": "p10_b1b",
          "label": "无损 2A+2C (c22/s0 均衡)",
          "tag": "Lossless",
          "fwd_ms": 14331.1,
          "bwd_ms": 40598.05,
          "opt_ms": 93.2,
          "total_ms": 55023.57,
          "speedup": 1.206,
          "alloc_gib": 90.55,
          "reserved_gib": 94.15,
          "loss0": 1.380269,
          "status": "PASS"
        },
        {
          "id": "p10_b1c",
          "label": "无损 2A+2C (c26/s22 最快无损)",
          "tag": "Lossless",
          "fwd_ms": 14384.23,
          "bwd_ms": 39128.48,
          "opt_ms": 96.39,
          "total_ms": 53611.32,
          "speedup": 1.238,
          "alloc_gib": 100.45,
          "reserved_gib": 108.38,
          "loss0": 1.380253,
          "status": "PASS"
        },
        {
          "id": "p10_b2b",
          "label": "全栈 2A+2B+2C (c22/s0)",
          "tag": "Full Stack (+2B)",
          "fwd_ms": 13156.04,
          "bwd_ms": 38140.31,
          "opt_ms": 93.51,
          "total_ms": 51390.56,
          "speedup": 1.292,
          "alloc_gib": 82.1,
          "reserved_gib": 85.29,
          "loss0": 1.380266,
          "status": "PASS"
        },
        {
          "id": "p10_b2a",
          "label": "全栈 2A+2B+2C (c22/s22 最快全栈)",
          "tag": "Full Stack (+2B)",
          "fwd_ms": 13216.72,
          "bwd_ms": 35228.12,
          "opt_ms": 93.55,
          "total_ms": 48533.54,
          "speedup": 1.368,
          "alloc_gib": 115,
          "reserved_gib": 126.62,
          "loss0": 1.380272,
          "status": "PASS"
        }
      ],
      "oom_boundary": "p10_B2c_full_stack_sp4_c16s16 → OOM (>141 GiB H20-3e 显存墙)"
    },
    "infer_50step": {
      "configs": [
        {
          "id": "base_sdpa",
          "label": "原始 SDPA 基线",
          "dit_s": 1228.01,
          "vae_s": 42.73,
          "other_s": 49.32,
          "total_e2e_s": 1320.06,
          "causal_s": 1274.71,
          "speedup_e2e": 1,
          "peak_vram_gib": 59.74,
          "tier": "Baseline"
        },
        {
          "id": "tiera_sdpa",
          "label": "Stage 1 缓存 (SDPA N0)",
          "dit_s": 1131.52,
          "vae_s": 42.73,
          "other_s": 47.05,
          "total_e2e_s": 1221.3,
          "causal_s": 1178.15,
          "speedup_e2e": 1.08,
          "peak_vram_gib": 49.86,
          "tier": "N0 Bit-Exact"
        },
        {
          "id": "tierb_bcfg_sdpa",
          "label": "Tier B 批 CFG (SDPA N0)",
          "dit_s": 966.86,
          "vae_s": 42.86,
          "other_s": 46.85,
          "total_e2e_s": 1056.57,
          "causal_s": 1013.57,
          "speedup_e2e": 1.25,
          "peak_vram_gib": 49.93,
          "tier": "N0 Bit-Exact"
        },
        {
          "id": "tierb_n0",
          "label": "Tier B2 推荐 N0 (paged_plan + 异步保存)",
          "dit_s": 697.56,
          "vae_s": 42.94,
          "other_s": 3.94,
          "total_e2e_s": 744.44,
          "causal_s": 744.44,
          "speedup_e2e": 1.76,
          "peak_vram_gib": 50.03,
          "tier": "Tier B2 N0 (推荐)"
        },
        {
          "id": "tierb_n1",
          "label": "Tier B2 N1 (+批 VAE 解码, PSNR 58.7 dB)",
          "dit_s": 698.02,
          "vae_s": 37.39,
          "other_s": 2.33,
          "total_e2e_s": 737.74,
          "causal_s": 737.74,
          "speedup_e2e": 1.78,
          "peak_vram_gib": 57.92,
          "tier": "Tier B2 N1"
        }
      ],
      "eval_all_7metrics": [
        {
          "metric": "PSNR",
          "unit": "dB",
          "higher_better": true,
          "v47_ref": 18.0993,
          "tierb_opt": 18.0992,
          "t2b_fp32_rope": 18.0733,
          "delta_tierb": -0.0001,
          "delta_2b": -0.026,
          "atol": 0.005
        },
        {
          "metric": "SSIM",
          "unit": "",
          "higher_better": true,
          "v47_ref": 0.50045,
          "tierb_opt": 0.50044,
          "t2b_fp32_rope": 0.49902,
          "delta_tierb": -0.00001,
          "delta_2b": -0.00144,
          "atol": 0.00005
        },
        {
          "metric": "LPIPS",
          "unit": "",
          "higher_better": false,
          "v47_ref": 0.41844,
          "tierb_opt": 0.41847,
          "t2b_fp32_rope": 0.41879,
          "delta_tierb": 0.00003,
          "delta_2b": 0.00037,
          "atol": 0.00005
        },
        {
          "metric": "FID",
          "unit": "",
          "higher_better": false,
          "v47_ref": 26.394,
          "tierb_opt": 26.348,
          "t2b_fp32_rope": 26.521,
          "delta_tierb": -0.046,
          "delta_2b": 0.127,
          "atol": 0.005
        },
        {
          "metric": "FVD",
          "unit": "",
          "higher_better": false,
          "v47_ref": 162.321,
          "tierb_opt": 161.268,
          "t2b_fp32_rope": 162.972,
          "delta_tierb": -1.054,
          "delta_2b": 0.642,
          "atol": 0.05
        },
        {
          "metric": "GeoKPM",
          "unit": "%",
          "higher_better": true,
          "v47_ref": 54.179,
          "tierb_opt": 54.11,
          "t2b_fp32_rope": 51.796,
          "delta_tierb": -0.069,
          "delta_2b": -2.378,
          "atol": 0.005,
          "highlight": true,
          "reported_ref": 54.174,
          "actual": 54.179
        },
        {
          "metric": "ActionAcc",
          "unit": "%",
          "higher_better": true,
          "v47_ref": 94.175,
          "tierb_opt": 94.172,
          "t2b_fp32_rope": 94.1,
          "delta_tierb": -0.003,
          "delta_2b": -0.074,
          "atol": 0.005
        }
      ],
      "honest_2b_callout": "v47 零样本开启 WAN_FP32_ROPE=1，在 400 段视频上测得 GeoKPM 51.796%。报告参考值为 54.174%，实际复跑为 54.179%。相对参考值下降 2.38 个百分点，触发 CAND_TOL_WARN。保持默认 WAN_FP32_ROPE=0。"
    },
    "distill_b3": {
      "gate3_sigma": 0.066,
      "gpu_pytest": "54/54 PASS",
      "arms": [
        {
          "id": "A1_base",
          "label": "原始 Self-Forcing 基线",
          "cycle_s": 277.1,
          "critic_rollout_s": 141.8,
          "critic_score_s": 68.8,
          "student_s": 66.5,
          "speedup": 1,
          "alloc_gib": 61.43,
          "reserved_gib": 71.82
        },
        {
          "id": "C1_speed",
          "label": "Tier B3 极速档 (Speed)",
          "cycle_s": 184,
          "critic_rollout_s": 81.2,
          "critic_score_s": 59.2,
          "student_s": 43.7,
          "speedup": 1.505,
          "alloc_gib": 56.6,
          "reserved_gib": 61.2
        },
        {
          "id": "C2_lowvram",
          "label": "Tier B3 低显存档 (+CPU 快照)",
          "cycle_s": 185.6,
          "critic_rollout_s": 81.3,
          "critic_score_s": 59.2,
          "student_s": 45.1,
          "speedup": 1.492,
          "alloc_gib": 35.69,
          "reserved_gib": 51.58
        }
      ]
    },
    "roofline_2c": {
      "h20_peak_tflops": 148,
      "triton_achieved_min": 134,
      "triton_achieved_max": 138,
      "utilization_pct_min": 91,
      "utilization_pct_max": 93,
      "tile_size": "64×64",
      "kernel_comparison": [
        {
          "cfg": "P4-w7",
          "base_flex_ms": 115.78,
          "unit1d_flex_ms": 63.71,
          "triton_64_ms": 43.99,
          "speedup_vs_base": 2.63,
          "triton_tflops": 134.2
        },
        {
          "cfg": "P4-w21",
          "base_flex_ms": 162,
          "unit1d_flex_ms": 101.04,
          "triton_64_ms": 79,
          "speedup_vs_base": 2.05,
          "triton_tflops": 135.4
        },
        {
          "cfg": "P6-w7",
          "base_flex_ms": 185.16,
          "unit1d_flex_ms": 105.61,
          "triton_64_ms": 67,
          "speedup_vs_base": 2.76,
          "triton_tflops": 135.8
        },
        {
          "cfg": "P6-w21",
          "base_flex_ms": 262.04,
          "unit1d_flex_ms": 164.37,
          "triton_64_ms": 121.65,
          "speedup_vs_base": 2.15,
          "triton_tflops": 136.5
        },
        {
          "cfg": "P10-w7",
          "base_flex_ms": 370.02,
          "unit1d_flex_ms": 205.32,
          "triton_64_ms": 131.84,
          "speedup_vs_base": 2.81,
          "triton_tflops": 137.1
        },
        {
          "cfg": "P10-w21",
          "base_flex_ms": 516.81,
          "unit1d_flex_ms": 310.23,
          "triton_64_ms": 225.78,
          "speedup_vs_base": 2.29,
          "triton_tflops": 138
        }
      ],
      "action_cross_ms_30l": [
        {
          "cfg": "P4-w21",
          "sdpa_ms": 576,
          "flex_ms": 223,
          "triton_ms": 138
        },
        {
          "cfg": "P10-w21",
          "sdpa_ms": 1485,
          "flex_ms": 550,
          "triton_ms": 332
        }
      ]
    },
    "architecture_stack": [
      {
        "id": "tier_b_base",
        "layer": "Layer 0 · Tier B 底座 (Opt-In 无损)",
        "flags": "WAN_GPU_BLOCKMASK=1 · WAN_CACHE_ACTION_MASKS=1 · WAN_FAST_ACTION_ATTN=1 · WAN_COMPILE_BLOCK=1",
        "mechanism": "GPU 并行构建注意力掩码 BlockMask，提速 74×。缓存动作掩码，用 torch.compile 合并单块运算。异步保存 14.6 GiB 的权重，写盘提速 1.48×。",
        "impact": "P4 训练提速 10.7%，Gate 3 偏差 0.0109σ。",
        "color": "var(--muted)"
      },
      {
        "id": "track_2a",
        "layer": "Layer 1 · Track 2A · FSDP2 + Ulysses 序列并行 (SP=4)",
        "flags": "WAN_FSDP2=1 · WAN_ULYSSES_SP=4 · WAN_FSDP2_PARAM_DTYPE=fp32_master",
        "mechanism": "按序列切成四份。在注意力计算前，各卡通过 All-to-All 互换数据，让每张卡拿到四分之一的注意力头和每个头的完整序列，形状为 [B, H/4, S, D]。",
        "impact": "与 2C 组合后，P10-w21 在 c30/s0 下从 80.67 降至 30.69 GiB。P4-w21 可关闭重计算。",
        "color": "var(--blue)"
      },
      {
        "id": "track_2c",
        "layer": "Layer 2 · Track 2C · 64×64 Triton 块稀疏 FA2 (Post-All-to-All 4D BHSD)",
        "flags": "WAN_FAST_SPARSE_ATTN=1 · WAN_FAST_SPARSE_ATTN_BACKEND=triton",
        "mechanism": "Ulysses 交换数据后，Triton 直接在 4D BHSD 排布上完成 64×64 块稀疏注意力的前向与反向计算，减少 128×128 瓦片的边缘浪费，避开 PyTorch 2.8 FlexAttention 在 H20-3e 上的 CUDA 700 错误。",
        "impact": "注意力算子加速 2.05–2.81×，达到 134–138 / 148 TFLOPS。与 2A 组合，P4 和 P10 最快无损训练分别加速 1.370× 和 1.238×。",
        "color": "var(--green)"
      },
      {
        "id": "track_2b",
        "layer": "Layer 3 · Track 2B (可选 N2) · 融合 RMSNorm(3072) + FP32 RoPE",
        "flags": "WAN_FP32_ROPE=1 · WAN_FP32_ROPE_FUSE_NORM=1 (默认关闭)",
        "mechanism": "在同一 Triton 算子中对 Q、K 做均方根归一化和 FP32 旋转位置编码，省去 FP64 复数转换和中间张量写回。中间舍入也可能随之改变。",
        "impact": "P4 提速至 1.465×，较无损档少用 12.73 GiB。P10 最快全栈档为 1.368×。零样本 GeoKPM 下降 2.38 pp，CAND_TOL_WARN，默认 WAN_FP32_ROPE=0。",
        "color": "var(--amber)"
      }
    ],
    "env_presets": [
      {
        "id": "strict_lossless_train_p4",
        "name": "严格无损训练 · P4-w21 (1.370×)",
        "badge": "Lossless 2A+2C",
        "summary": "8× H20-3e · c0/s0 · 18,329.06 ms/步 · 分配 / 保留显存 122.38 / 126.77 GiB",
        "env": {
          "WAN_FSDP2": "1",
          "WAN_ULYSSES_SP": "4",
          "WAN_FAST_SPARSE_ATTN": "1",
          "WAN_FAST_SPARSE_ATTN_BACKEND": "triton",
          "WAN_COMPILE_BLOCK": "1",
          "WAN_CKPT_BLOCKS": "0",
          "WAN_SAC_ATTN": "0",
          "WAN_FLEX_MODE": "default",
          "WAN_FLEX_KOPT": "0",
          "WAN_GPU_BLOCKMASK": "1",
          "WAN_CACHE_ACTION_MASKS": "1",
          "WAN_FAST_ACTION_ATTN": "1",
          "WAN_FP32_ROPE": "0"
        }
      },
      {
        "id": "strict_lossless_train_p10",
        "name": "严格无损训练 · P10-w21 (1.238×)",
        "badge": "Lossless P10",
        "summary": "8× H20-3e · c26/s22 · 53,611.32 ms/步 · 100.45 GiB。改用 c30/s0 可降至 30.69 GiB，提速 1.130×。",
        "env": {
          "WAN_FSDP2": "1",
          "WAN_ULYSSES_SP": "4",
          "WAN_FAST_SPARSE_ATTN": "1",
          "WAN_FAST_SPARSE_ATTN_BACKEND": "triton",
          "WAN_COMPILE_BLOCK": "1",
          "WAN_CKPT_BLOCKS": "26",
          "WAN_SAC_ATTN": "22",
          "WAN_FLEX_MODE": "default",
          "WAN_FLEX_KOPT": "0",
          "WAN_GPU_BLOCKMASK": "1",
          "WAN_CACHE_ACTION_MASKS": "1",
          "WAN_FAST_ACTION_ATTN": "1",
          "WAN_FP32_ROPE": "0"
        }
      },
      {
        "id": "full_stack_train",
        "name": "全栈极速训练 · +Track 2B (P4 1.465× / P10 1.368×)",
        "badge": "Tier N2 (+2B)",
        "summary": "P4 选 c0/s0，17,145.69 ms/步。P10 选 c22/s22，48,533.54 ms/步。2B 仅供主动试验，零样本 GeoKPM 下降 2.38 pp。",
        "env": {
          "WAN_FSDP2": "1",
          "WAN_ULYSSES_SP": "4",
          "WAN_FAST_SPARSE_ATTN": "1",
          "WAN_FAST_SPARSE_ATTN_BACKEND": "triton",
          "WAN_COMPILE_BLOCK": "1",
          "WAN_CKPT_BLOCKS": "0",
          "WAN_SAC_ATTN": "0",
          "WAN_FLEX_MODE": "default",
          "WAN_FLEX_KOPT": "0",
          "WAN_GPU_BLOCKMASK": "1",
          "WAN_CACHE_ACTION_MASKS": "1",
          "WAN_FAST_ACTION_ATTN": "1",
          "WAN_FP32_ROPE": "1",
          "WAN_FP32_ROPE_FUSE_NORM": "1"
        }
      },
      {
        "id": "lossless_infer_50step",
        "name": "无损 50 步推理 · Tier B2 (1.76× N0)",
        "badge": "Infer N0",
        "summary": "DiT 697.56 s，端到端 744.44 s，显存 50.03 GiB。冻结评测 7/7 通过。",
        "env": {
          "WAN_HIER_INFER_KERNEL": "paged_plan",
          "WAN_BATCHED_CFG": "1",
          "WAN_SKIP_UNUSED_CACHED_MASKS": "1",
          "WAN_CACHE_ACTION_MASKS": "1",
          "WAN_HOST_KV_CURSORS": "1",
          "WAN_CACHE_TEXT_KV": "1",
          "WAN_CACHE_NEG_PROMPT_OFFLOAD_T5": "1",
          "WAN_ASYNC_VAE_SAVE": "1",
          "WAN_BATCHED_VAE_DECODE": "0",
          "WAN_FP32_ROPE": "0"
        }
      },
      {
        "id": "distill_accelerated",
        "name": "加速蒸馏 · Tier B3 Low-VRAM (1.492× / -41.9% VRAM)",
        "badge": "Distill B3",
        "summary": "每周期 185.6 s，分配显存 35.69 GiB。改用 MULTICS_DISTILL_CPU_SNAPSHOT=0 可选 184.0 s 的极速档。",
        "env": {
          "WAN_FLEX_MODE": "default",
          "WAN_FLEX_KOPT": "0",
          "WAN_HIER_BLOCKMASK_COMPILE": "1",
          "WAN_HIER_INFER_KERNEL": "sdpa",
          "MULTICS_DISTILL_FAST_WINDOW": "1",
          "MULTICS_DISTILL_FAST_ROLLOUT": "1",
          "MULTICS_DISTILL_FAST_GATHER": "1",
          "MULTICS_DISTILL_FAST_SNAPSHOT": "1",
          "MULTICS_DISTILL_COMPILE": "1",
          "MULTICS_DISTILL_FUSED_ADAMW": "1",
          "MULTICS_DISTILL_CPU_SNAPSHOT": "1"
        }
      }
    ],
    "env_help": {
      "WAN_FSDP2": "让各张显卡共同保存参数、梯度和优化器状态，减少单卡常驻显存。",
      "WAN_ULYSSES_SP": "指定共同处理一条长序列的显卡数。4 表示按序列分给四张卡。",
      "WAN_FSDP2_PARAM_DTYPE": "设置参数的存储精度。fp32_master 保留高精度主权重。",
      "WAN_FAST_SPARSE_ATTN": "只对掩码允许的瓦片执行快速注意力计算。",
      "WAN_FAST_SPARSE_ATTN_BACKEND": "选择稀疏注意力实现。triton 指定自研的 64×64 算子。",
      "WAN_COMPILE_BLOCK": "编译一个 Transformer 块的运算图，减少重复调度。",
      "WAN_CKPT_BLOCKS": "设置启用激活检查点的层数 c。前向少存中间量，反向按需重算。",
      "WAN_SAC_ATTN": "设置选择性保留注意力结果的层数 s，减少反向重算并增加显存占用。",
      "WAN_FLEX_MODE": "设置 FlexAttention 工作模式。实测预设沿用 default。",
      "WAN_FLEX_KOPT": "控制 FlexAttention 的内核优化选项。实测预设为 0。",
      "WAN_GPU_BLOCKMASK": "由 GPU 并行生成标明可见区域的块掩码。",
      "WAN_CACHE_ACTION_MASKS": "缓存控制动作可见范围的掩码，避免每步重建。",
      "WAN_FAST_ACTION_ATTN": "启用动作交叉注意力的快速实现，把按键与对应画面关联。",
      "WAN_FP32_ROPE": "改用 FP32 旋转位置编码。零样本 GeoKPM 下降 2.38 pp，默认值为 0。",
      "WAN_FP32_ROPE_FUSE_NORM": "与 FP32 RoPE 同时使用，将 RMSNorm 融入同一算子，可能改变中间舍入。",
      "WAN_HIER_INFER_KERNEL": "选择分层注意力推理实现。paged_plan 使用分页计划，sdpa 使用缩放点积注意力。",
      "WAN_BATCHED_CFG": "将有条件和无条件两次预测合成一批，减少单独调度。",
      "WAN_SKIP_UNUSED_CACHED_MASKS": "跳过当前推理路径用不到的缓存掩码。",
      "WAN_HOST_KV_CURSORS": "用主机端游标记录注意力键和值的缓存位置。",
      "WAN_CACHE_TEXT_KV": "复用固定文本提示对应的注意力键和值。",
      "WAN_CACHE_NEG_PROMPT_OFFLOAD_T5": "缓存负向提示的编码后，将 T5 文本编码器移出显存。",
      "WAN_ASYNC_VAE_SAVE": "异步保存解码视频，减少等待写盘的时间。",
      "WAN_BATCHED_VAE_DECODE": "合批解码多个视角。0 保留 N0 路径，1 切换到有数值差异的 N1。",
      "WAN_HIER_BLOCKMASK_COMPILE": "编译分层注意力的块掩码构建过程。",
      "MULTICS_DISTILL_FAST_WINDOW": "加速蒸馏训练时对局部时间窗的处理。",
      "MULTICS_DISTILL_FAST_ROLLOUT": "加速学生模型根据之前生成的画面继续预测。",
      "MULTICS_DISTILL_FAST_GATHER": "使用快速路径汇集蒸馏计算所需的数据。",
      "MULTICS_DISTILL_FAST_SNAPSHOT": "启用快速快照，缩短保存训练状态的时间。",
      "MULTICS_DISTILL_COMPILE": "编译蒸馏训练中的运算，降低反复执行的调度开销。",
      "MULTICS_DISTILL_FUSED_ADAMW": "合并 AdamW 优化器的多项参数更新操作。",
      "MULTICS_DISTILL_CPU_SNAPSHOT": "把快照放入主机内存。1 优先节约显存，0 优先缩短周期。"
    }
  },
  "stage_b": {
    "track_3a": {
      "audit_verdict": "PASS",
      "csv_total": 173,
      "train_csvs": 61,
      "train_csv_breakdown": {
        "P2": 1,
        "P4": 30,
        "P6": 15,
        "P8": 3,
        "P10": 12
      },
      "excluded_train_matches": 20,
      "excluded_union_matches": 21,
      "leakage_finding": "first100.full.csv 与 v47 的 Stage-2 训练集共享 1 场比赛中的 1 个回合（match_id=2391949）。旧清单 p1-2-3-4_test 去除重叠后只剩对局 2391952（de_inferno）。",
      "files_verified": "2,100 / 2,100 (4.02 GiB, 0 dropped)",
      "val90r": {
        "rows": 100,
        "rounds": 90,
        "matches": 81,
        "spawn": 9,
        "post_spawn": 91,
        "sha256": "8c1c24f177f69f39..."
      },
      "val60r": {
        "rows": 67,
        "rounds": 60,
        "matches": 54,
        "spawn": 5,
        "post_spawn": 62,
        "sha256": "1f22b5525b694c3b..."
      },
      "map_distribution": [
        {
          "map": "de_anubis",
          "val90r_rounds": 20,
          "val90r_clips": 20,
          "val60r_rounds": 14,
          "val60r_clips": 14
        },
        {
          "map": "de_dust2",
          "val90r_rounds": 20,
          "val90r_clips": 20,
          "val60r_rounds": 13,
          "val60r_clips": 13
        },
        {
          "map": "de_inferno",
          "val90r_rounds": 10,
          "val90r_clips": 20,
          "val60r_rounds": 7,
          "val60r_clips": 14
        },
        {
          "map": "de_mirage",
          "val90r_rounds": 20,
          "val90r_clips": 20,
          "val60r_rounds": 13,
          "val60r_clips": 13
        },
        {
          "map": "de_overpass",
          "val90r_rounds": 20,
          "val90r_clips": 20,
          "val60r_rounds": 13,
          "val60r_clips": 13
        }
      ],
      "acceptance_scorecard": [
        {
          "check": "clean_install",
          "status": "passed",
          "evidence": "Eval Py3.12 (38 pkgs, 40s) + Infer Py3.13 (130 pkgs, 59s), 无回退 venv"
        },
        {
          "check": "inference-assets.json",
          "status": "passed",
          "evidence": "1,712 文件清单 (685,725 B)，异地重定向 asset_manifest verify rc=0"
        },
        {
          "check": "original_v47_baseline",
          "status": "passed",
          "evidence": "400 clips 7/7 指标在容差内 (GeoKPM 54.1789%, PSNR 18.0993)"
        },
        {
          "check": "metric_repeatability",
          "status": "passed",
          "evidence": "2× GPU 重跑 exact_match=true，differences=[]，6 产物 SHA256 逐字节一致"
        },
        {
          "check": "generation_repeatability",
          "status": "partial_subset",
          "evidence": "7 张 GPU 的 7/7 行，共 28 段视频、1.04B 个 RGB 像素，5 级比对均 100% bit_exact。首行无钩子对照 zero_perturbation_verified=true。"
        },
        {
          "check": "camera (SfM) / infer100",
          "status": "not_run",
          "evidence": "留待 Stage C Track C1 在单 Pod 完整闭环执行"
        }
      ],
      "source": "stage_b/3a_eval_ruler/RESULTS_3A.md"
    },
    "track_3b": {
      "audit_verdict": "PASS",
      "scientific_verdict": "INCONCLUSIVE_OR_OTHER_MECHANISM",
      "caveat": "Rung-2 的 6 个十人回合来自同一场留出对局 2391951（de_ancient，训练重叠为 0）。独立对局 n=1，Holm p=1.0，局内统计仅供探索。v47 已开启 simplex_pool_size=10 和 simplex_train_sample_vertex_ids=True，训练见过全部顶点。",
      "roterr_unit_note": "RotErr 单位为 rad (42 帧累计弧度)，英文标注为 rad (42f sum)。",
      "part_a_gate": {
        "scope": "8 连续窗口 (2391951/r01) · 904 几何观测 × 4 层 = 3,616 层级记录 (n_static=0 缺 Awpy 网格)",
        "models": [
          {
            "id": "Pose-Only",
            "label": "仅位姿 3 特征逻辑回归基线",
            "auroc": 0.80301,
            "ci_lo": null,
            "ci_hi": null,
            "ece": null,
            "gain": 0,
            "per_layer": null,
            "note": "Leave-one-clip-out 非循环对照"
          },
          {
            "id": "V25",
            "label": "V25 (视觉监督 RICE 25k)",
            "auroc": 0.79225,
            "ci_lo": 0.58731,
            "ci_hi": 0.89202,
            "ece": 0.54542,
            "gain": -0.01076,
            "per_layer": [
              0.8315,
              0.7773,
              0.7582,
              0.8115
            ],
            "note": "下界 0.587 < 0.60 且未超位姿基线 (-0.011)"
          },
          {
            "id": "G25",
            "label": "G25 (无监督 RICE 25k)",
            "auroc": 0.56415,
            "ci_lo": 0.51166,
            "ci_hi": 0.58756,
            "ece": 0.64449,
            "gain": -0.23886,
            "per_layer": [
              0.4543,
              0.6473,
              0.6821,
              0.643
            ],
            "note": "接近随机，本场低于位姿基线 (-0.239)"
          },
          {
            "id": "G20",
            "label": "G20 (无监督 RICE 20k)",
            "auroc": 0.5473,
            "ci_lo": 0.48826,
            "ci_hi": 0.58341,
            "ece": 0.6309,
            "gain": -0.25571,
            "per_layer": [
              0.4659,
              0.6236,
              0.6057,
              0.6335
            ],
            "note": "接近随机，本场低于位姿基线 (-0.256)"
          }
        ]
      },
      "cam_qk_tap": {
        "round_note": "CamQKTap 在第 0 轮（r06/f330）记录 30 层数据。max rho_q = 0.01470 (L27 p9)，89/300 > 1%，min kappa_q = 0.99988。H1 锚点互换（+0.000034 MSE）与平移裁剪（-0.000006 MSE）均未缩小阵营差距。",
        "team0_median_rho_a": 0.008158,
        "team1_median_rho_a": 0.00988,
        "team0_median_rho_swap": 0.009203,
        "team1_median_rho_swap": 0.008726,
        "max_rho_q": 0.0147,
        "min_kappa_q": 0.99988,
        "gt_1pct_ratio": "89 / 300",
        "layers": [
          {
            "layer": 0,
            "t0_rho_a": 0.00523,
            "t1_rho_a": 0.00463,
            "max_rho_a": 0.00597,
            "min_kappa_a": 0.99998,
            "t0_rho_swap": 0.00526,
            "t1_rho_swap": 0.0059,
            "gt_1pct_count": 0
          },
          {
            "layer": 1,
            "t0_rho_a": 0.01171,
            "t1_rho_a": 0.01122,
            "max_rho_a": 0.01301,
            "min_kappa_a": 0.99992,
            "t0_rho_swap": 0.0121,
            "t1_rho_swap": 0.01194,
            "gt_1pct_count": 10
          },
          {
            "layer": 2,
            "t0_rho_a": 0.0096,
            "t1_rho_a": 0.01019,
            "max_rho_a": 0.01091,
            "min_kappa_a": 0.99994,
            "t0_rho_swap": 0.01008,
            "t1_rho_swap": 0.00927,
            "gt_1pct_count": 3
          },
          {
            "layer": 3,
            "t0_rho_a": 0.00838,
            "t1_rho_a": 0.00923,
            "max_rho_a": 0.00949,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00904,
            "t1_rho_swap": 0.00826,
            "gt_1pct_count": 0
          },
          {
            "layer": 4,
            "t0_rho_a": 0.00821,
            "t1_rho_a": 0.00918,
            "max_rho_a": 0.00966,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00889,
            "t1_rho_swap": 0.00819,
            "gt_1pct_count": 0
          },
          {
            "layer": 5,
            "t0_rho_a": 0.00884,
            "t1_rho_a": 0.00956,
            "max_rho_a": 0.0099,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00957,
            "t1_rho_swap": 0.00896,
            "gt_1pct_count": 0
          },
          {
            "layer": 6,
            "t0_rho_a": 0.00812,
            "t1_rho_a": 0.00842,
            "max_rho_a": 0.00885,
            "min_kappa_a": 0.99996,
            "t0_rho_swap": 0.00866,
            "t1_rho_swap": 0.00868,
            "gt_1pct_count": 0
          },
          {
            "layer": 7,
            "t0_rho_a": 0.01111,
            "t1_rho_a": 0.01116,
            "max_rho_a": 0.01197,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.0125,
            "t1_rho_swap": 0.01163,
            "gt_1pct_count": 10
          },
          {
            "layer": 8,
            "t0_rho_a": 0.01139,
            "t1_rho_a": 0.01115,
            "max_rho_a": 0.01264,
            "min_kappa_a": 0.99992,
            "t0_rho_swap": 0.01219,
            "t1_rho_swap": 0.01176,
            "gt_1pct_count": 8
          },
          {
            "layer": 9,
            "t0_rho_a": 0.01063,
            "t1_rho_a": 0.01192,
            "max_rho_a": 0.01335,
            "min_kappa_a": 0.99991,
            "t0_rho_swap": 0.01274,
            "t1_rho_swap": 0.0122,
            "gt_1pct_count": 9
          },
          {
            "layer": 10,
            "t0_rho_a": 0.01014,
            "t1_rho_a": 0.01102,
            "max_rho_a": 0.01156,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.01204,
            "t1_rho_swap": 0.01062,
            "gt_1pct_count": 7
          },
          {
            "layer": 11,
            "t0_rho_a": 0.00882,
            "t1_rho_a": 0.01011,
            "max_rho_a": 0.01076,
            "min_kappa_a": 0.99994,
            "t0_rho_swap": 0.01077,
            "t1_rho_swap": 0.00952,
            "gt_1pct_count": 4
          },
          {
            "layer": 12,
            "t0_rho_a": 0.00847,
            "t1_rho_a": 0.01041,
            "max_rho_a": 0.01161,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.01008,
            "t1_rho_swap": 0.00925,
            "gt_1pct_count": 4
          },
          {
            "layer": 13,
            "t0_rho_a": 0.00898,
            "t1_rho_a": 0.01142,
            "max_rho_a": 0.01298,
            "min_kappa_a": 0.99991,
            "t0_rho_swap": 0.01092,
            "t1_rho_swap": 0.00942,
            "gt_1pct_count": 5
          },
          {
            "layer": 14,
            "t0_rho_a": 0.0081,
            "t1_rho_a": 0.01048,
            "max_rho_a": 0.01171,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.01062,
            "t1_rho_swap": 0.00878,
            "gt_1pct_count": 5
          },
          {
            "layer": 15,
            "t0_rho_a": 0.00783,
            "t1_rho_a": 0.01043,
            "max_rho_a": 0.01238,
            "min_kappa_a": 0.99992,
            "t0_rho_swap": 0.0092,
            "t1_rho_swap": 0.00844,
            "gt_1pct_count": 3
          },
          {
            "layer": 16,
            "t0_rho_a": 0.00735,
            "t1_rho_a": 0.00989,
            "max_rho_a": 0.01167,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.0088,
            "t1_rho_swap": 0.00786,
            "gt_1pct_count": 1
          },
          {
            "layer": 17,
            "t0_rho_a": 0.00651,
            "t1_rho_a": 0.00929,
            "max_rho_a": 0.01149,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.00763,
            "t1_rho_swap": 0.00743,
            "gt_1pct_count": 1
          },
          {
            "layer": 18,
            "t0_rho_a": 0.00617,
            "t1_rho_a": 0.00816,
            "max_rho_a": 0.00931,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00727,
            "t1_rho_swap": 0.00677,
            "gt_1pct_count": 0
          },
          {
            "layer": 19,
            "t0_rho_a": 0.00593,
            "t1_rho_a": 0.0079,
            "max_rho_a": 0.00907,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00679,
            "t1_rho_swap": 0.00656,
            "gt_1pct_count": 0
          },
          {
            "layer": 20,
            "t0_rho_a": 0.00683,
            "t1_rho_a": 0.00843,
            "max_rho_a": 0.00907,
            "min_kappa_a": 0.99996,
            "t0_rho_swap": 0.00808,
            "t1_rho_swap": 0.00736,
            "gt_1pct_count": 0
          },
          {
            "layer": 21,
            "t0_rho_a": 0.00544,
            "t1_rho_a": 0.00746,
            "max_rho_a": 0.00903,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00651,
            "t1_rho_swap": 0.00639,
            "gt_1pct_count": 0
          },
          {
            "layer": 22,
            "t0_rho_a": 0.00432,
            "t1_rho_a": 0.00607,
            "max_rho_a": 0.00741,
            "min_kappa_a": 0.99997,
            "t0_rho_swap": 0.00501,
            "t1_rho_swap": 0.00516,
            "gt_1pct_count": 0
          },
          {
            "layer": 23,
            "t0_rho_a": 0.00404,
            "t1_rho_a": 0.00608,
            "max_rho_a": 0.00743,
            "min_kappa_a": 0.99996,
            "t0_rho_swap": 0.00466,
            "t1_rho_swap": 0.00534,
            "gt_1pct_count": 0
          },
          {
            "layer": 24,
            "t0_rho_a": 0.00637,
            "t1_rho_a": 0.00882,
            "max_rho_a": 0.01052,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.00747,
            "t1_rho_swap": 0.00763,
            "gt_1pct_count": 1
          },
          {
            "layer": 25,
            "t0_rho_a": 0.00658,
            "t1_rho_a": 0.00839,
            "max_rho_a": 0.00978,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00746,
            "t1_rho_swap": 0.00739,
            "gt_1pct_count": 0
          },
          {
            "layer": 26,
            "t0_rho_a": 0.00815,
            "t1_rho_a": 0.01156,
            "max_rho_a": 0.01396,
            "min_kappa_a": 0.99989,
            "t0_rho_swap": 0.0095,
            "t1_rho_swap": 0.00932,
            "gt_1pct_count": 4
          },
          {
            "layer": 27,
            "t0_rho_a": 0.00879,
            "t1_rho_a": 0.01191,
            "max_rho_a": 0.0147,
            "min_kappa_a": 0.99988,
            "t0_rho_swap": 0.01016,
            "t1_rho_swap": 0.00981,
            "gt_1pct_count": 5
          },
          {
            "layer": 28,
            "t0_rho_a": 0.00892,
            "t1_rho_a": 0.01176,
            "max_rho_a": 0.01353,
            "min_kappa_a": 0.9999,
            "t0_rho_swap": 0.01046,
            "t1_rho_swap": 0.00962,
            "gt_1pct_count": 5
          },
          {
            "layer": 29,
            "t0_rho_a": 0.00892,
            "t1_rho_a": 0.01046,
            "max_rho_a": 0.01236,
            "min_kappa_a": 0.99992,
            "t0_rho_swap": 0.00894,
            "t1_rho_swap": 0.01067,
            "gt_1pct_count": 4
          }
        ]
      },
      "part_b_arms": [
        {
          "id": "GT",
          "label": "GT 真值对照",
          "sfm_valid_n": 55,
          "sfm_valid_pct": 91.67,
          "roterr_common_rad": 0.354,
          "roterr_worst_rad": 4.567,
          "transerr_common": 3.699,
          "cammc_common": 3.916,
          "geokpm_all": 47.99,
          "psnr": null,
          "lpips": null,
          "fvd": null,
          "action_bal": null,
          "tf_mse": null,
          "periods": [
            58.12,
            53,
            39.24,
            32.44
          ]
        },
        {
          "id": "A",
          "label": "Arm A (零样本基线)",
          "sfm_valid_n": 14,
          "sfm_valid_pct": 23.33,
          "roterr_common_rad": 2.044,
          "roterr_worst_rad": 25.422,
          "transerr_common": 11.588,
          "cammc_common": 12.955,
          "geokpm_all": 28.36,
          "psnr": 16.016,
          "lpips": 0.4941,
          "fvd": 467.12,
          "action_bal": 63.74,
          "tf_mse": 0.333613,
          "periods": [
            46.03,
            29.91,
            15.39,
            12.97
          ]
        },
        {
          "id": "B",
          "label": "Arm B (拓扑上限 K_max≤4)",
          "sfm_valid_n": 15,
          "sfm_valid_pct": 25,
          "roterr_common_rad": 2.288,
          "roterr_worst_rad": 25.034,
          "transerr_common": 10.196,
          "cammc_common": 12.233,
          "geokpm_all": 27.5,
          "psnr": 16.026,
          "lpips": 0.4943,
          "fvd": 432.58,
          "action_bal": 63.3,
          "tf_mse": 0.332564,
          "periods": [
            45.12,
            26.95,
            16.81,
            12.34
          ]
        },
        {
          "id": "C",
          "label": "Arm C (分角色 Log-N)",
          "sfm_valid_n": 19,
          "sfm_valid_pct": 31.67,
          "roterr_common_rad": 2.237,
          "roterr_worst_rad": 23.226,
          "transerr_common": 10.257,
          "cammc_common": 12.156,
          "geokpm_all": 28.5,
          "psnr": 15.934,
          "lpips": 0.4954,
          "fvd": 501.94,
          "action_bal": 63.01,
          "tf_mse": 0.333298,
          "periods": [
            45.67,
            28.72,
            18,
            12.19
          ]
        },
        {
          "id": "D",
          "label": "Arm D (B+C 联合干预)",
          "sfm_valid_n": 15,
          "sfm_valid_pct": 25,
          "roterr_common_rad": 2.192,
          "roterr_worst_rad": 24.944,
          "transerr_common": 9.663,
          "cammc_common": 11.581,
          "geokpm_all": 27.49,
          "psnr": 16.066,
          "lpips": 0.4926,
          "fvd": 426.62,
          "action_bal": 62.46,
          "tf_mse": 0.332459,
          "periods": [
            44.84,
            27.29,
            17.13,
            11.41
          ]
        }
      ],
      "period_labels": [
        "Period 0 (f1–44)",
        "Period 1 (f45–92)",
        "Period 2 (f93–140)",
        "Period 3 (f141–164)"
      ],
      "tf_extra": [
        {
          "cond": "C_global (朴素全局 Log-N)",
          "mse": 0.338309,
          "delta": "+0.004695 (6/6 变差)"
        },
        {
          "cond": "H1_anchor_swap (p5 锚点)",
          "mse": 0.333647,
          "delta": "+0.000034 (局内描述)"
        },
        {
          "cond": "H1_trel_clip (p4_p99=2.58316)",
          "mse": 0.333608,
          "delta": "-0.000006 (局内描述)"
        }
      ]
    },
    "track_3c": {
      "audit_verdict": "PASS",
      "pod1_status": "partial",
      "pod2_status": "partial",
      "honest_partial_note": "两个 Pod 均执行成功，科学验收为 partial。Pod 1 的 core_4p_p10_b2 未通过标定门槛，geokpm_valid=false。代码快照缺少 Multics_github/，未做原生 P4 和 GT IDM 校准。4P step3000 与 10P step1000 的比较受多因素混杂影响。Pod 2 只有一场独立对局 2391952（de_inferno，n=1），inferential_ok=false，Holm p=1.0，只能作描述性解读。",
      "pod1_ue5": {
        "sampson_naive_px": 15.47,
        "sampson_true_px": 0.523,
        "sampson_ratio": 29.6,
        "gt_geokpm_pair_macro_naive": 36.67,
        "gt_geokpm_pair_macro_true": 64.06,
        "gt_geokpm_pair_macro_gain_pp": 27.38,
        "gt_geokpm_clustered_naive": 32.77,
        "gt_geokpm_clustered_true": 61.94,
        "gt_geokpm_clustered_gain_pp": 29.18,
        "gt_clustered_ci": "[+10.14, +88.54] pp (6 matches, p=0.03125)",
        "cells": [
          {
            "id": "core_10p_b1",
            "label": "UE5 10P step1000 (Batch-1 ID)",
            "steps": "5.5k / w=7",
            "psnr": 16.78,
            "lpips": 0.4838,
            "drift_lpips": 0.3328,
            "geokpm_73": 21.77,
            "geokpm_57": 28.34,
            "cal_valid": true,
            "idm_raw": 68.74,
            "idm_bal": 53.79
          },
          {
            "id": "core_4p_p10_b1",
            "label": "UE5 4P step3000 → 10P (Batch-1 ID)",
            "steps": "16.25k / w=21",
            "psnr": 16.92,
            "lpips": 0.4457,
            "drift_lpips": 0.3138,
            "geokpm_73": 22.06,
            "geokpm_57": 35.46,
            "cal_valid": true,
            "idm_raw": 68.36,
            "idm_bal": 53.15
          },
          {
            "id": "core_4p_p10_b2",
            "label": "UE5 4P step3000 → 10P (UE7B OOD 备选)",
            "steps": "16.25k / w=21",
            "psnr": 12.4,
            "lpips": 0.6089,
            "drift_lpips": 0.4187,
            "geokpm_73": 10.33,
            "geokpm_57": 6.17,
            "cal_valid": false,
            "idm_raw": 73.86,
            "idm_bal": 53.63
          }
        ],
        "hidden_lead_pp": 7.12,
        "ue7b_psnr_drop_db": -4.52,
        "idm_bal_range": "53.15% – 53.79% (未校准 OOD)",
        "wall_min": 113,
        "vfov_true": 57.6216,
        "vfov_naive": 73.74,
        "ue7b_vs_static_db": -2.59
      },
      "pod2_n4": {
        "steps": 80,
        "matches_n": 1,
        "match_id": "2391952 (de_inferno)",
        "arms": [
          {
            "id": "arm1",
            "label": "Arm 1 · P' 基线 (cp=0.0)",
            "wall_s": 1523,
            "rel_cost": 1,
            "tf_mse": 0.35535,
            "c1_psnr": 13.68,
            "c2_psnr": 11.24,
            "c1_lpips": 0.5336,
            "c2_lpips": 0.6829,
            "lpips_drift": 0.1493,
            "c1_geokpm": 22.1,
            "c2_geokpm": 12.24,
            "c1_action": 96.23,
            "c2_action": 92.69
          },
          {
            "id": "arm2",
            "label": "Arm 2 · P' + CP0.5",
            "wall_s": 1523,
            "rel_cost": 1,
            "tf_mse": 0.35204,
            "c1_psnr": 13.63,
            "c2_psnr": 10.31,
            "c1_lpips": 0.5346,
            "c2_lpips": 0.6964,
            "lpips_drift": 0.1618,
            "c1_geokpm": 22.63,
            "c2_geokpm": 12.32,
            "c1_action": 96.14,
            "c2_action": 93.14
          },
          {
            "id": "arm3",
            "label": "Arm 3 · P' + CP0.5 + HierDeltaMem",
            "wall_s": 3308,
            "rel_cost": 2.17,
            "tf_mse": 0.35581,
            "c1_psnr": 12.78,
            "c2_psnr": 10.4,
            "c1_lpips": 0.5641,
            "c2_lpips": 0.6933,
            "lpips_drift": 0.1292,
            "c1_geokpm": 19.77,
            "c2_geokpm": 10.73,
            "c1_action": 96.23,
            "c2_action": 93.59
          }
        ],
        "delta_mem_diag": {
          "keys_verified": "132 / 132",
          "gammas_frozen": "18 / 18 全部停在 -4.000 (sigmoid=0.018)",
          "o_agent_norm": 0.0882,
          "q_agent_norm": 0.0855,
          "brownian_floor": 0.1118,
          "active_gate": 0.27,
          "zero_out_delta_mse": 0.00000634,
          "cost_multiplier": 2.17,
          "val90r_contiguity_note": "独立连续性审计确认 val90r 含 0 个 ≥3 连续行回合，未来多块长程评估须从 Track 3A 清单构建独立连续窗口集 (n≥6 对局)。"
        },
        "wall_min": 246,
        "R": 2,
        "frames": 321,
        "inferential_ok": false
      },
      "scientific_verdict": "partial"
    }
  },
  "stage_c": {
    "schema_note": "为单条轨道的 live_results 填入 JSON 对象即可显示回填结果。null 表示尚无实测。",
    "tracks": [
      {
        "id": "C1",
        "slug": "c1_val90r",
        "title": "C1 · val90r 无泄漏基线与相机重建验收",
        "subtitle": "在 5 张地图、81 场独立对局的 90 个回合上补测相机轨迹。",
        "status": "Phase 0 设计完成 · Codex 预检加固中",
        "budget_min": "215–221 min (1× 8× H20-3e)",
        "opus_cost_usd": 1.78,
        "opus_thinking_tokens": 71534,
        "core_question": "使用 COLMAP 3.11 和 GLOMAP 1.0 重跑两次，相机评测能复现吗？计划在 val90r 的 400 段生成视频上发布含分地图置信区间的 10 项基线，补齐 STATUS.md 里的 camera 项。",
        "key_design": [
          "8 张卡各用独立进程生成 val90r 视频，共 400 段。CPU 同时用 32 或 40 个工作进程做 SfM 重建。",
          "对 first100 的相机评测重复两次。另在 val90r 的 400 段真值视频上跑 SfM，作为重建可行性的对照，计划与主任务并行。",
          "Inferno 的一场对局占 20% 权重。按地图分层重复抽样（Bootstrap）估算置信区间，减少混合抽样带来的失真。",
          "核验 evaluation/ 冻结清单 79/79。首行先行试跑，若 PSNR 低于 12 dB 则停止。"
        ],
        "schematic_type": "c1_pipeline",
        "live_results": null
      },
      {
        "id": "C2",
        "slug": "c2_fp32_ft",
        "title": "C2 · FP32 RoPE 适应微调与 2×2 对照",
        "subtitle": "追查默认关闭的 2B 为何让零样本 GeoKPM 下降 2.38 pp，检验能否兼顾 1.465× / 1.368× 的训练提速和跨视角一致性。",
        "status": "Phase 0 设计完成 · Codex 预检加固中",
        "budget_min": "322 min 推荐 (S=160) / 207 min 兜底 (S=120)",
        "opus_cost_usd": 1.91,
        "opus_thinking_tokens": 81331,
        "core_question": "GeoKPM 下降可能来自权重与计算精度不匹配（H_mismatch）、融合 RMSNorm 改变舍入（D1）、FP32 本身的精度损失（H_intrinsic）或采样噪声。如何分开检验？",
        "key_design": [
          "D1 分别运行 FUSE_NORM=0 和 FUSE_NORM=1。检验跳过中间 BF16 舍入，是否会让约 20% 的 Q、K 元素偏移 1 ULP，即相邻可表示数之间的间隔。",
          "Arm A 用 FP64 训练，Arm B 用 FP32 训练，各 160 步。两组各用 FP64 和 FP32 评测，覆盖 val60r 中的 16 场比赛和 first100 的 8 行记录。",
          "用哈希逐一比对 1,280 段训练视频的输入顺序，控制重新初始化 AdamW 带来的早期波动。",
          "若 D1 支持融合归一化是主因，追加 v47@32_nofuse，直接测试关闭融合后的零样本表现。"
        ],
        "schematic_type": "c2_matrix",
        "live_results": null
      },
      {
        "id": "C3",
        "slug": "c3_distill",
        "title": "C3 · Self-Forcing 少步蒸馏的速度与质量",
        "subtitle": "在 8 张 H20-3e 上复核蒸馏训练 1.505× 加速，再对照 4 步、8 步学生与 50 步教师。",
        "status": "Phase 0 设计完成 · Codex 预检加固中",
        "budget_min": "203.5 min 规划 (硬上限 225 min)",
        "opus_cost_usd": 3.92,
        "opus_thinking_tokens": 113895,
        "core_question": "先用 16 步 ODE 预热，再做 24 次学生更新和 72 次判别器更新。4 步或 8 步学生能多接近 50 步教师？8 卡实际能生成多少帧？",
        "key_design": [
          "在 8 张 H20 上按 A1 → C1 → C2 → A2 各启一次独立进程。复核 1.505× 加速，以及 C2 使用 CPU 快照后能否把显存控制在 40 GiB 以内。",
          "按预算自适应规划步数，比较 11 个生成分组，包括 T50-G5/G1、N8/N4、S4-INIT/MID/FINAL、S8-RN/ODE。",
          "按相同步数比较 S4-FINAL 与 N4-RN、S8-RN 与 N8-RN。在 16 或 32 场独立对局上做配对检验。",
          "计划测量 8 GPU 的 4+4 实时流水线，预估约 19 FPS。同后端单卡理论加速约为 4 步 20.4×、8 步 11.3×。"
        ],
        "schematic_type": "c3_frontier",
        "live_results": null
      },
      {
        "id": "C4A",
        "slug": "c4a_warm_mem",
        "title": "C4A · 暖启动 HierDeltaMem 能记多久？",
        "subtitle": "为三组参数设置不同学习率，在至少 12 场独立对局的连续 321 帧上验证长程记忆。",
        "status": "Phase 0 设计完成 · Codex 预检加固中",
        "budget_min": "245.8 min 标称 (含重试 261.4 min)",
        "opus_cost_usd": 3.94,
        "opus_thinking_tokens": 124607,
        "core_question": "原设置的 LR × S = 0.0024，未能推动门控更新。若让记忆更早发挥作用，第 2 段画面能否更接近真值，表现为 LPIPS 降低？",
        "key_design": [
          "主干学习率设为 3e-5，记忆矩阵设为 3e-4（ε=1e-10），18 个标量与偏置设为 1e-3（wd=0，ε=1e-10）。",
          "将 gamma_init 从 -4.0 调到 -2.0。此时 γ=0.119，半衰期 5.5 块，隔 8 块还能保留 36%，可跨过 7 块的注意力窗口，避开原设置的 1.37× 振幅外推。",
          "先跑 Arm 2。第 20 步用收益统计量 t_b 和校正后的噪声底 0.268 检查激活，允许调整一次学习率后重试。",
          "先在 OpenCS2 探测连续窗口，再转到 UE5 5592_v1 的 56 场对局。主要看第 2 段 LPIPS，并把记忆输出置零，检验改善是否依赖记忆。"
        ],
        "schematic_type": "c4a_retention",
        "live_results": null
      },
      {
        "id": "C4B",
        "slug": "c4b_p10_adapt",
        "title": "C4B · 十人同时出现时，微调能改善几何吗？",
        "subtitle": "对照 64 步十人适应和四人微调，用 8 场独立比赛评估 SfM 与最后一段的 GeoKPM。",
        "status": "Phase 0 设计完成 · Codex 预检加固中",
        "budget_min": "232 min 规划 (硬上限 255 min)",
        "opus_cost_usd": 1.62,
        "opus_thinking_tokens": 65276,
        "core_question": "v47 已见过全部 10 个顶点。单场诊断中，调整 Log-N 后仍有 68–77% 的视频无法完成 SfM。若用 10 人同时出现的窗口微调 64 步，重建成功率能提高吗？",
        "key_design": [
          "同一组时间窗设三组对照。Zero-shot 使用 v47，P10-adapt 训练 64 步（P=10、G=4、Hub=26），P4-control 训练 64 步（P=4、G=2、Hub=16）。",
          "排除 first100 和 2391951，选取跨地图的 8 场独立比赛，每组 80 段视频。用精确双侧配对符号翻转检验，最小 Holm p=0.0156。",
          "十人适应须同时胜过零样本和四人对照。两项主要指标为 42 帧 SfM 注册率（门槛 +20 pp）和 Period-3 GeoKPM（门槛 +5 pp）。",
          "用 10 步线性热身缓和新建 AdamW 时 5.7× 的初始能量冲击。CPU 预审 5,100 项文件，将结果写入 C4B_DOMAIN_LOCK.json。"
        ],
        "schematic_type": "c4b_causal",
        "live_results": null
      }
    ]
  },
  "audits": {
    "contracts": [
      {
        "name": "私有仓只读边界",
        "metric": "git status clean @ 7a8878b",
        "status": "PASS",
        "detail": "Stage B 全程及仪表盘构建均严格只读，零公开推送，零 S3/OSS 代码自动上传"
      },
      {
        "name": "Package Lock 封包完整性",
        "metric": "1,306 files · 4 modules",
        "status": "PASS",
        "detail": "verify_package.py PASS。check_workspace.py 14 实验 / 19 导航文档全部通过"
      },
      {
        "name": "UE5 数据协议与锁清单",
        "metric": "54 / 54 locked deps",
        "status": "PASS",
        "detail": "ue5_dataset/ue.py check PASS。严禁使用 dataset/train.csv，全部锁定 split_5592_v1 / split_5717_v1"
      },
      {
        "name": "冻结评测后端 (evaluation/)",
        "metric": "79 / 79 bundled files",
        "status": "PASS",
        "detail": "634 文件总清单 SHA256 861bc7cf... 零篡改。eval_all verify-backend 前后双检 rc=0"
      },
      {
        "name": "Stage A 算子与 AST 不变性",
        "metric": "9/9 Triton · 357/357 CPU/Gloo",
        "status": "PASS",
        "detail": "train() AST 与 2459222 逐字节一致。默认 OFF 下 24/24 输出与 177/177 梯度逐字节一致"
      },
      {
        "name": "集群清理与零孤儿 Pod",
        "metric": "0 active H20 pods",
        "status": "PASS",
        "detail": "所有阶段性 H20 实验作业均已终止释放，产物全部持久化归档并完成离线校验"
      }
    ],
    "commit_ledger": [
      {
        "sha": "b4ce86c",
        "scope": "Stage 1 (N0)",
        "summary": "Opt-in 无损 N0 训练与推理开关 (Multics_exp + distill/)"
      },
      {
        "sha": "c7efbb7",
        "scope": "P2/P3 + HierDeltaMem",
        "summary": "修复 clean-context/causal-forcing/simplex 缺陷，新增 opt-in HierDeltaMem"
      },
      {
        "sha": "31c8bd8",
        "scope": "Tier B3 (Distill)",
        "summary": "Self-Forcing 1.505× 加速 / -41.9% VRAM，0.066σ Gate 3，54/54 GPU pytest"
      },
      {
        "sha": "251e5c6",
        "scope": "Tier B1 (Train)",
        "summary": "Stage-2 训练 1.107× P4 / 74× BlockMask / 1.48× 异步存盘，0.0109σ Gate 3"
      },
      {
        "sha": "0628282",
        "scope": "Tier B2 (Infer)",
        "summary": "50 步推理 1.75–1.76× E2E / -9.71 GiB VRAM，first100 400 视频 eval_all 全通"
      },
      {
        "sha": "386d2e6",
        "scope": "Tier B Seal",
        "summary": "151/151 H20-3e 回归 + Codex 6.3 Ultra 合并审计 PASS 后封包"
      },
      {
        "sha": "9168ee1",
        "scope": "Upstream Docs",
        "summary": "合入 UE7B 5717_v1 数据协议、UE5 Batch-1 4P/6P/10P 权重与 OSS 路由"
      },
      {
        "sha": "2459222",
        "scope": "Merge Seal",
        "summary": "--no-ff 洁净合入上游并重封 package.lock.json (1,299 文件)"
      },
      {
        "sha": "f75f37d",
        "scope": "Stage A · 2A",
        "summary": "Opt-in FSDP2 + Ulysses 序列并行 (WAN_FSDP2, WAN_ULYSSES_SP)"
      },
      {
        "sha": "fd0fbc6",
        "scope": "Stage A · 2B",
        "summary": "Opt-in 融合 RMSNorm(3072) + FP32 RoPE (WAN_FP32_ROPE) 接入 2A"
      },
      {
        "sha": "31cdcb1",
        "scope": "Stage A · 2C",
        "summary": "Opt-in 64×64 Triton 块稀疏 FA2 (WAN_FAST_SPARSE_ATTN) + 2A+2B+2C 叠加"
      },
      {
        "sha": "bd76f6b",
        "scope": "Stage A Audit",
        "summary": "闭环 5 轮 Codex 6.3 Ultra 审计，仅改动 Multics_exp/ 14 文件，357/357 测试通过"
      },
      {
        "sha": "7a8878b",
        "scope": "Stage A HEAD",
        "summary": "重封 1,306 文件 package.lock.json 并推送至私有 origin/main"
      }
    ],
    "model_provenance": [
      {
        "role": "零基础交互解读与科研可视化",
        "model": "GPT 6.3 Astra Ultra",
        "scope": "离线站点架构、交互实验、SVG 图表与阅读体验",
        "verdict": "本版",
        "artifact": "dashboard/astra63_provenance.json"
      },
      {
        "role": "Stage A 跨家族代码与合入审计",
        "model": "Codex 6.3 Ultra",
        "scope": "5 轮审计 (2459222..bd76f6b)",
        "verdict": "PASS",
        "artifact": "logs/tierb_plus/stage_a_merge/codex_audit.json"
      },
      {
        "role": "Stage B 结果交叉核验 (Part 1 · 3A + 3C + Repo)",
        "model": "Codex 6.3 Ultra",
        "scope": "2 轮独立核验 · 10.24M in / 50.6k out tokens · 0 数值偏差",
        "verdict": "PASS",
        "artifact": "stage_b/results_audit_3a_3c.json"
      },
      {
        "role": "Stage B 结果交叉核验 (Part 2 · 3B + Cleanup + Repo)",
        "model": "Codex 6.3 Ultra",
        "scope": "2 轮独立核验 · 7.13M in / 41.9k out tokens · 487/487 全匹配",
        "verdict": "PASS",
        "artifact": "stage_b/results_audit_3b.json"
      },
      {
        "role": "Stage B 实验设计与 Stage C 五轨 Phase 0 设计",
        "model": "Claude Opus 5.6 Max",
        "scope": "C1 ($1.78) · C2 ($1.91) · C3 ($3.92) · C4A ($3.94) · C4B ($1.62) · 零拒答",
        "verdict": "SUCCEEDED",
        "artifact": "stage_c/*/c*_design.json"
      }
    ]
  },
  "glossary": {
    "world": {
      "name": "World Model（世界模型）",
      "intuition": "想象你刚迈进门，身边的朋友应该能在自己的画面里同时看到你。",
      "role": "Multics 根据每位玩家的初始画面、键鼠动作和相机位姿，一起预测 4 人或 10 人接下来看到的画面。",
      "detail": "模型从同步视频里学习动作和画面变化之间的关系。单个视角看起来真实，仍可能与同伴看到的方位或时刻冲突，因此要单独评测跨视角几何。"
    },
    "dit": {
      "name": "DiT（扩散 Transformer）",
      "intuition": "像一个修图小组，每轮先交换线索，再把带噪的草图修得清楚一点。",
      "role": "Multics 使用 30 层 Wan2.2-5B DiT。每个去噪步都用这些层处理压缩画面、位置和动作，标准推理执行 50 步。",
      "detail": "Transformer 把一小片画面写成一个向量，称为 token。注意力让每个 token 带着问题 Q 去匹配其他 token 的线索 K，再按相关程度汇总内容 V。层数是一次预测的深度，步数是反复预测的次数。"
    },
    "vae": {
      "name": "VAE 潜空间压缩（变分自编码器）",
      "intuition": "先把厚厚的连环画压成一叠速记卡，改完卡片后再还原画面。",
      "role": "Wan2.2 VAE 把每人的 165 帧、352×640 像素视频表示为 42 个潜帧，每个潜帧有 22×40 个位置和 48 个通道。",
      "detail": "编码器把视频变成紧凑的数字表示，称为潜变量。这个表示所在的空间叫潜空间。DiT 在这里去噪，解码器再把它还原成像素。生成时模型只获得初始画面和控制条件，后续真值画面用于训练或评测。"
    },
    "forcing": {
      "name": "Diffusion Forcing（扩散强迫）",
      "intuition": "给故事的前后段加上不同厚度的雾，让模型看着较清楚的前文续写模糊的后文。",
      "role": "Multics 按时间块处理潜帧，让后续预测借助已有上下文。真实前缀和模型自己生成的前缀，能给出很不一样的长程表现。",
      "detail": "扩散训练让模型学习从噪声中恢复信号。不同时间块可以使用不同的噪声强度，配合因果掩码，较早的块不能偷看将来的内容。若推理时早期画面已有偏差，后面的块可能继续放大它。"
    },
    "simplex": {
      "name": "Simplex-RoPE（单纯形旋转位置编码）",
      "intuition": "给每位玩家一枚平等的身份标记，避免编号相邻的人天然显得更亲近。",
      "role": "v47 训练时从 10 个顶点中随机分配玩家身份，已经见过全部单个顶点。十人同时出现仍会改变玩家之间交换信息的方式。",
      "detail": "RoPE 用旋转把位置信息写进注意力的 Q 和 K。正单纯形的任意两个不同顶点在高维空间中等距。把它画成平面多边形只为方便选点，屏幕上的弦长无法表示真实距离。"
    },
    "hub": {
      "name": "Flexible Grouping & Hub Tokens（动态分层分组）",
      "intuition": "先在小组内交流，再派代表向全体转达重点。",
      "role": "每组有 5 个局部 Hub，另有 6 个全局 Hub。四人分两组，共 16 个通信令牌，十人分四组，共 26 个。",
      "detail": "Hub 是模型可以读写的汇总向量。不同层级的 Hub 在局部与全局之间传递上下文，让跨玩家信息共享不必依赖所有画面片段两两直接通信。"
    },
    "sparse": {
      "name": "Block-Sparse Attention（块稀疏注意力）",
      "intuition": "只打开课表里确实有课的教室，整间空教室就不用开灯。",
      "role": "时间因果关系、局部窗口和分组决定哪些 token 可以交流。整块都不可见时，GPU 可以跳过这一块。",
      "detail": "注意力矩阵的一行对应一个查询，一列对应一条候选线索。掩码标出允许参与的格子。只要一个瓦片里有需要的格子，硬件就可能连带处理一些无效位置。瓦片越贴合可见区域，边缘浪费越少。"
    },
    "fsdp": {
      "name": "FSDP2（全分片数据并行 v2）",
      "intuition": "一套很重的教材分给几个人保管，上课时再凑齐当前章节。",
      "role": "Track 2A 让多个 GPU 分担模型参数、梯度和优化器状态，给十人长序列留出更多显存。",
      "detail": "训练需要权重、记录修改方向的梯度，以及帮助更新权重的优化器状态。分片后各卡只常驻一部分，计算时通过通信临时收集所需参数。它与分担长序列激活的 Ulysses-SP 互补。"
    },
    "sp": {
      "name": "Ulysses-SP（序列并行）",
      "intuition": "四个人平时各读四分之一的书，讨论时每人换成通读全书、只回答一类问题。",
      "role": "SP=4 将长序列分给四张 GPU。注意力计算前，四卡交换数据，每张卡能看到完整序列，负责 24 个注意力头中的 6 个。",
      "detail": "这种交换叫 All-to-All。注意力算完再交换回来，继续按序列分工。它改变每张卡保管的内容与计算布局，同时保留每个头原本能看到的信息。"
    },
    "triton": {
      "name": "Triton FA2（64×64 自定义算子）",
      "intuition": "用更小的方砖铺不规则地面，边角需要裁掉的部分就少了。",
      "role": "Track 2C 用 Triton 编写 64×64 块稀疏 FlashAttention-2 算子。P10-w21 的内核耗时从 516.81 ms 降到 225.78 ms。",
      "detail": "Triton 是编写 GPU 计算程序的工具。FA2 分块读取数据，边算边更新归一化结果，减少完整注意力矩阵的读写。算子加速只覆盖它自己的运行时间，整步训练还包括其他层、通信和更新。"
    },
    "rope": {
      "name": "RoPE FP64 vs FP32 与融合 RMSNorm",
      "intuition": "同一道算术题，中途先四舍五入和最后再取整，答案可能略有不同。",
      "role": "可选 2B 把均方根归一化和位置旋转放进同一算子。v47 直接切换后，GeoKPM 下降 2.38 pp，触发 CAND_TOL_WARN，默认 WAN_FP32_ROPE=0。",
      "detail": "RMSNorm 调整向量的整体尺度，RoPE 再按位置旋转向量。FP64、FP32 和 BF16 能保留的有效数字不同。C2 将分别检查旋转精度和跳过中间 BF16 舍入的影响，当前尚未确定主因。"
    },
    "geo": {
      "name": "GeoKPM（LoFTR 对极几何匹配）",
      "intuition": "两个视角都看见同一扇窗时，检查它在两张图里的位置能否对应起来。",
      "role": "LoFTR 在同步视角里寻找可能属于同一物体的点对。评测用小于 10 px 的几何误差门槛判断匹配，比例越高通常越好。",
      "detail": "点的位置必须符合两台相机的相对姿态和镜头参数。即便图像完全真实，镜头参数填错也会错判。比较 GeoKPM 时须核对相机校准、可见区域筛选和样本平均方式。"
    },
    "sampson": {
      "name": "Sampson Error（桑普森对极误差）",
      "intuition": "只看一张图还不知道地标有多远，但可以推算它在另一张图里应该落在哪条线上。",
      "role": "UE5 真值视频换回正确的相机内参后，误差中位数从 15.47 px 降到 0.523 px。这里沿用评测报告的像素口径。",
      "detail": "第一张图上的一点对应一条空间射线，它投到第二张图上通常是一条对极线。Sampson 误差用两张图上几何约束的变化率，近似衡量需要把匹配位置修正多少。图中单边点线距离只帮助理解方向。"
    },
    "fov": {
      "name": "Camera vFOV（相机垂直视场角）",
      "intuition": "站在原地换成更广的镜头，同一画面就能装进更多天空和地面。",
      "role": "UE5 视频的真实垂直视场角为 57.6216°。误用 CS2 的 73.74° 会改变几何评测使用的焦距。",
      "detail": "在针孔相机模型下，画面高为 H 像素时，垂直焦距为 H / [2 tan(vFOV / 2)]。画面高度固定，视场角越大，焦距越短。同一个像素反推出来的空间方向也随之改变。"
    },
    "sfm": {
      "name": "SfM / COLMAP / GLOMAP（运动恢复结构）",
      "intuition": "追踪墙角在连续照片里如何移动，就能同时推断拍摄者走过的路线和墙角的位置。",
      "role": "相机评测用 COLMAP 与 GLOMAP 从视频中恢复相机轨迹，再与参考轨迹对照。先看轨迹能否重建，再看成功样本的误差。",
      "detail": "SfM 利用多张图像里的对应点估计相机位置、朝向和场景结构。画面模糊、纹理不足或几何不一致都可能导致注册失败。只比较重建成功的样本会遗漏大量困难案例。"
    },
    "rot": {
      "name": "RotErr（42 帧累计弧度）",
      "intuition": "每帧都记下相机朝向偏了多少，再把 42 次偏差加起来。",
      "role": "相机旋转误差越低越好。单位为 rad (42 帧累计弧度)，也写作 rad (42f sum)。比较时要注明采用哪些可重建视频。",
      "detail": "共同有效口径只比较各组都成功恢复轨迹的视频。最坏值填补口径还会给失败样本计入惩罚。按视频平均与先按回合再平均也会改变权重，因此须同时查看有效率和汇总方式。"
    },
    "idm": {
      "name": "CS-IDM（反向动力学动作评测）",
      "intuition": "把操作录像给另一位观察者看，请他猜玩家刚才按了哪个键。",
      "role": "独立的逆动力学模型从画面变化反推按键，再与输入动作核对，检验玩家能否控制生成视频。",
      "detail": "某个按键很少被按下时，总猜没按也可能有很高的普通准确率。平衡准确率会照顾两种状态。迁移到 UE5 前需要先在真值视频上校准，否则无法区分生成错误和动作识别错误。"
    },
    "distill": {
      "name": "DMD2 / Self-Forcing（少步蒸馏）",
      "intuition": "让学生用更少的步骤完成老师的工作，还要练习接着自己写过的内容继续往下写。",
      "role": "Tier B3 加速蒸馏训练。Stage C 的 C3 将比较 4 步、8 步学生与 50 步教师，检查省时后能保留多少画质和几何一致性。",
      "detail": "DMD2 用分布匹配训练学生，让它生成的样本整体接近教师。Self-Forcing 让模型在训练时也接触自己生成的历史。蒸馏训练周期缩短与部署时生成帧率提高是两项独立问题。"
    },
    "memory": {
      "name": "HierDeltaMem（层次增量记忆）",
      "intuition": "画面离开短期视野前，先把重要变化写进一本随身笔记。",
      "role": "N4 的第三组加入记忆模块，尝试在局部注意力窗口之外保留线索。80 步后 18 个门控参数都停在 -4.000。",
      "detail": "门控控制每次写入多少新信息，以及保留多少旧信息。写入太弱时，启用模块也可能几乎不影响预测。C4A 计划改变初始门控与学习率，再把记忆输出置零，检验模型是否真正使用了它。"
    },
    "split": {
      "name": "Data Leakage & Match-Disjoint Split（防数据泄漏划分）",
      "intuition": "考试要整套换题，只换练习题的截图仍可能让人凭记忆答对。",
      "role": "3A 发现旧评测集 first100 与训练集共享对局 2391949。新的 val90r 和嵌套的 val60r 按整场比赛排除训练重叠。",
      "detail": "同场比赛里的回合、片段和不同玩家视角可能共享路线与事件。划分时按比赛编号整体隔离，分析时也要区分独立比赛数和视频条数。一场比赛抽出再多片段，独立比赛数仍然为一。"
    }
  }
};
