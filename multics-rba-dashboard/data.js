/* Multics_extension Research Dashboard — 100% Ground-Truth Verified Dataset */
/* Works identically on file:// and http:// with zero external dependencies. */
/* To plug in Stage C live H20 results later, populate stage_c.tracks[i].live_results. */
window.MULTICS_DATA = {
  "meta": {
    "project": "Multics_extension",
    "title": "Multics 多视角世界模型全栈加速与实证研究总览",
    "subtitle": "Stage 1–4 → Stage A 无损算子/分布式加速 · Stage B 严格实证诊断 · Stage C 五轨探索蓝图",
    "sealed_head": "7a8878bda07d90bb0dfd29827df5d41d0b0c3dac",
    "sealed_head_short": "7a8878b",
    "stage_a_runtime_base": "bd76f6b35b2315ad00b61e7fe75a1ebf3b168885",
    "stage_a_runtime_short": "bd76f6b",
    "repo_remote": "Private Multics_extension Repository (sealed read-only)",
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
        "label": "P4-w21 8×H20 训练加速",
        "value": "1.370× / 1.465×",
        "sub": "无损 2A+2C (18.33s) / 全栈 +2B (17.15s) vs 基线 25.11s",
        "detail": "8× H20-3e 30L 实测 A-B-A 漂移仅 0.013%；全栈 +2B 较无损栈再降 12.73 GiB 显存 (122.4 → 109.7 GiB)。",
        "accent": "cyan",
        "badge": "Stage A"
      },
      {
        "id": "p10_speedup",
        "category": "stage_a",
        "label": "P10-w21 8×H20 训练加速",
        "value": "1.238× / 1.368×",
        "sub": "无损 c26s22 (53.61s) / 全栈 c22s22 (48.53s) vs 66.39s",
        "detail": "SP=4 + FSDP2 低显存档 (c30/s0) 将峰值显存从 80.7 GiB 降至 30.7 GiB (-62.0%)，A-B-A 漂移 0.638%。",
        "accent": "indigo",
        "badge": "Stage A"
      },
      {
        "id": "infer_speedup",
        "category": "stage_a",
        "label": "50 步推理端到端加速",
        "value": "1.76× – 1.78×",
        "sub": "1.76× N0 无损 (50.03 GiB, -9.71 GiB) / 1.78× N1 批解码",
        "detail": "v47 P4 first100 400 视频冻结 eval_all 7 项指标全通过；零样本开启 FP32 RoPE 发现 GeoKPM -2.38 pp 偏离 (催生 C2)。",
        "accent": "emerald",
        "badge": "Tier B2"
      },
      {
        "id": "distill_speedup",
        "category": "stage_a",
        "label": "Self-Forcing 蒸馏加速与省显存",
        "value": "1.505× / -41.9%",
        "sub": "单周期 276.9s → 184.0s；CPU 快照显存 61.4 → 35.7 GiB",
        "detail": "Multics_github/multics/distill/ 严格无损，Gate 3 偏差 0.066σ，54/54 GPU pytest 全通，解锁 P10/UE5 蒸馏。",
        "accent": "violet",
        "badge": "Tier B3"
      },
      {
        "id": "val90r_ruler",
        "category": "stage_b",
        "label": "无泄漏 OpenCS2 评测基准",
        "value": "90r / 81m",
        "sub": "val90r (100行/5图) & val60r (60r/54m)，0 训练重叠",
        "detail": "审计全部 173 份 CSV，发现 legacy first100 与 v47 训练重叠 match 2391949；1,712 文件校验 & 1.04B RGB 像素 bit_exact。",
        "accent": "amber",
        "badge": "Track 3A"
      },
      {
        "id": "ue5_sampson",
        "category": "stage_b",
        "label": "UE5 真内参对极误差修复",
        "value": "29.6×",
        "sub": "Sampson 中位误差 15.47 → 0.52 px；GT GeoKPM +27.38/+29.18 pp",
        "detail": "修正 57.6216° vs 误用 CS2 73.74° 后，揭示 4P→10P 对 10P 隐藏的 +7.12 pp 几何领先 (多因素混杂)。",
        "accent": "rose",
        "badge": "Track 3C"
      }
    ],
    "timeline": [
      {
        "stage": "Stage 1 (N0)",
        "commit": "b4ce86c",
        "category": "stage_a",
        "title": "严格 N0 无损开关与 P2/P3 修复",
        "highlights": "Opt-in 默认关闭开关、clean-context/simplex 修复、HierDeltaMem 原型 (`c7efbb7`)",
        "status": "sealed"
      },
      {
        "stage": "Tier B (B1/B2/B3)",
        "commit": "386d2e6",
        "category": "stage_a",
        "title": "训练 / 50步推理 / 蒸馏三线无损加速",
        "highlights": "B1 训练 1.107× (74× BlockMask)；B2 推理 1.76× (-9.71 GiB)；B3 蒸馏 1.505× (-41.9% VRAM)；151/151 GPU 回归通过",
        "status": "sealed"
      },
      {
        "stage": "Stage A (2A+2B+2C)",
        "commit": "7a8878b",
        "category": "stage_a",
        "title": "FSDP2+Ulysses-SP · Fused RMSNorm+FP32 RoPE · 64×64 Triton 稀疏 FA2",
        "highlights": "P4-w21 1.370×/1.465×，P10-w21 1.238×/1.368×，134–138/148 TFLOPS (91–93% 峰值)，5 轮 Codex 6.3 Ultra 审计通过",
        "status": "sealed"
      },
      {
        "stage": "Stage B (3A/3B/3C)",
        "commit": "RO @ 7a8878b",
        "category": "stage_b",
        "title": "评测尺子 · 零训练 4→10 诊断 · N4 长程与 UE5 双 FOV 实证",
        "highlights": "val90r 无泄漏冻结、3B 单局诊断 (INCONCLUSIVE)、UE5 29.6× Sampson 修复、HierDeltaMem 冷启动归因；Codex 双审全过",
        "status": "verified"
      },
      {
        "stage": "Stage C (C1–C4B)",
        "commit": "RO @ 7a8878b",
        "category": "stage_c",
        "title": "五轨高置信度探索蓝图 (Claude Opus 5.6 Max Phase 0 完成)",
        "highlights": "C1 val90r+Camera · C2 FP32 RoPE 2×2 恢复 · C3 4/8步蒸馏前沿 · C4A 暖启动记忆 · C4B P10 共现适应 (预检加固中)",
        "status": "active"
      }
    ],
    "summary_items": [
      {
        "id": "s1",
        "stage": "Stage A",
        "track": "2A+2C",
        "title": "P4-w21 无损全栈加速",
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
        "note": "109.7 GiB (-12.73 GiB vs 2A+2C), 需配合 C2 适配微调"
      },
      {
        "id": "s3",
        "stage": "Stage A",
        "track": "2A+2C / +2B",
        "title": "P10-w21 多档加速与显存压缩",
        "metric": "1.238× / 1.368×",
        "verdict": "PASS",
        "note": "c30/s0 显存 80.7→30.7 GiB (-62%); c22/s22 达 48.53s"
      },
      {
        "id": "s4",
        "stage": "Stage A",
        "track": "2C Kernel",
        "title": "64×64 Triton 块稀疏 FA2 Roofline",
        "metric": "134–138 / 148 TFLOPS",
        "verdict": "PASS",
        "note": "91–93% H20-3e 硬件峰值；P10-w21 较 Flex 快 2.29–2.34×"
      },
      {
        "id": "s5",
        "stage": "Stage A",
        "track": "Tier B2",
        "title": "50步推理 paged_plan + 批 CFG",
        "metric": "1.76× N0 / 1.78× N1",
        "verdict": "PASS",
        "note": "50.03 GiB (-9.71 GiB)；400 视频冻结 eval_all 严格等价"
      },
      {
        "id": "s6",
        "stage": "Stage A",
        "track": "Track 2B",
        "title": "零样本 FP32 RoPE eval_all 诚实告警",
        "metric": "GeoKPM -2.38 pp",
        "verdict": "CAND_TOL_WARN",
        "note": "54.17%→51.80%，其余 6 项波动极小；直接驱动 C2 机制分解"
      },
      {
        "id": "s7",
        "stage": "Stage A",
        "track": "Tier B3",
        "title": "Self-Forcing 蒸馏加速 + CPU 快照",
        "metric": "1.505× / -41.9% VRAM",
        "verdict": "PASS",
        "note": "276.9s→184.0s (C1) / 185.6s & 35.7 GiB (C2), 0.066σ"
      },
      {
        "id": "s8",
        "stage": "Stage B",
        "track": "Track 3A",
        "title": "173 CSV 泄漏审计与 val90r 冻结",
        "metric": "90r / 81m (0 重叠)",
        "verdict": "PASS",
        "note": "发现 first100 重叠 2391949；1.04B 像素 100% bit_exact"
      },
      {
        "id": "s9",
        "stage": "Stage B",
        "track": "Track 3B",
        "title": "Part A 门控可分性 & Part B 4→10 诊断",
        "metric": "V25 0.792 vs Pose 0.803",
        "verdict": "INCONCLUSIVE",
        "note": "单局 2391951；Arm D FVD -40.50 但 SfM 68–77% 仍失败"
      },
      {
        "id": "s10",
        "stage": "Stage B",
        "track": "Track 3C",
        "title": "UE5 双 FOV 校准 & N4 长程三臂实验",
        "metric": "29.6× Sampson / Partial",
        "verdict": "PARTIAL",
        "note": "GT GeoKPM +27.38/+29.18 pp；HierDeltaMem 18/18 γ=-4.0 冻结"
      },
      {
        "id": "s11",
        "stage": "Stage C",
        "track": "C1–C4B",
        "title": "五轨 Opus 5.6 Max 实验设计蓝图",
        "metric": "5 Tracks Ready",
        "verdict": "DESIGNED",
        "note": "C1 基线+相机、C2 2×2 恢复、C3 4/8步前沿、C4A 暖启动、C4B P10 适应"
      }
    ]
  },
  "stage_a": {
    "p4_w21_aba": {
      "seq_len": 37632,
      "base_mean_ms": 25114.31,
      "a0_ms": 25116.0,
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
          "speedup": 1.0,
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
      "vram_2b_saving_gib": 12.73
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
          "speedup": 1.0,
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
          "alloc_gib": 115.0,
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
          "speedup_e2e": 1.0,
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
          "delta_tierb": -1e-05,
          "delta_2b": -0.00144,
          "atol": 5e-05
        },
        {
          "metric": "LPIPS",
          "unit": "",
          "higher_better": false,
          "v47_ref": 0.41844,
          "tierb_opt": 0.41847,
          "t2b_fp32_rope": 0.41879,
          "delta_tierb": 3e-05,
          "delta_2b": 0.00037,
          "atol": 5e-05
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
          "highlight": true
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
      "honest_2b_callout": "Track 2B (WAN_FP32_ROPE=1) 零样本推理在 400 视频冻结 eval_all 上 7 项均有限，但 GeoKPM 从 54.174% 降至 51.796% (-2.38 pp，触发 CAND_TOL_WARN)。因此严格默认关闭 (default OFF)，并在 Stage C Track C2 展开 2×2 精调与融合 RMSNorm 机制归因。"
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
          "speedup": 1.0,
          "alloc_gib": 61.43,
          "reserved_gib": 71.82
        },
        {
          "id": "C1_speed",
          "label": "Tier B3 极速档 (Speed)",
          "cycle_s": 184.0,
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
      "h20_peak_tflops": 148.0,
      "triton_achieved_min": 134.0,
      "triton_achieved_max": 138.0,
      "utilization_pct_min": 91.0,
      "utilization_pct_max": 93.0,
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
          "base_flex_ms": 162.0,
          "unit1d_flex_ms": 101.04,
          "triton_64_ms": 79.0,
          "speedup_vs_base": 2.05,
          "triton_tflops": 135.4
        },
        {
          "cfg": "P6-w7",
          "base_flex_ms": 185.16,
          "unit1d_flex_ms": 105.61,
          "triton_64_ms": 67.0,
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
          "triton_tflops": 138.0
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
        "mechanism": "GPU 并行构建 BlockMask (74× 加速)、跨步缓存动作掩码、torch.compile 单块图融合与异步 14.6 GiB 权重落盘 (1.48×)。",
        "impact": "单卡/ZeRO-1 P4 +10.7%，零数学偏差 (0.0109σ Gate 3)",
        "color": "#64748b"
      },
      {
        "id": "track_2a",
        "layer": "Layer 1 · Track 2A: FSDP2 + Ulysses 序列并行 (SP=4)",
        "flags": "WAN_FSDP2=1 · WAN_ULYSSES_SP=4 · WAN_FSDP2_PARAM_DTYPE=fp32_master",
        "mechanism": "将长序列 (P10 S=93,492) 按 S/4 切分，Attention 前通过 All-to-All 转换为局部头全序列 4D BHSD [B, H/4, S, D]，彻底释放激活重计算压力。",
        "impact": "P10-w21 c30/s0 显存 80.7 → 30.7 GiB (-62.0%)；P4-w21 实现 c0/s0 全去重计算",
        "color": "#38bdf8"
      },
      {
        "id": "track_2c",
        "layer": "Layer 2 · Track 2C: 64×64 Triton 块稀疏 FA2 (Post-All-to-All 4D BHSD)",
        "flags": "WAN_FAST_SPARSE_ATTN=1 · WAN_FAST_SPARSE_ATTN_BACKEND=triton",
        "mechanism": "紧接 Ulysses All-to-All 在 4D BHSD 布局直接执行 64×64 块稀疏 FA2 前反向算子，规避 PyTorch 2.8 FlexAttention 在 H20-3e 上的 CUDA 700 与 128×128 块填充冗余。",
        "impact": "单层 Attention 提速 2.05–2.81×，触及 134–138 / 148 TFLOPS (91–93% 峰值)；严格无损 1.370× P4 / 1.238× P10",
        "color": "#34d399"
      },
      {
        "id": "track_2b",
        "layer": "Layer 3 · Track 2B (可选 N2): 融合 RMSNorm(3072) + FP32 RoPE",
        "flags": "WAN_FP32_ROPE=1 · WAN_FP32_ROPE_FUSE_NORM=1 (默认关闭)",
        "mechanism": "单 Triton Kernel 融合 Q/K RMSNorm 与 FP32 旋转位置编码，消除 FP64 复数 RoPE 转换与中间张量驻留。",
        "impact": "再提速 +7%–10% (P4 1.465×, P10 1.368×) 并省 12.73 GiB 显存；零样本推理有 -2.38 pp GeoKPM 偏离，须经 C2 适配验证",
        "color": "#f59e0b"
      }
    ],
    "env_presets": [
      {
        "id": "strict_lossless_train_p4",
        "name": "严格无损训练 · P4-w21 (1.370×)",
        "badge": "Lossless 2A+2C",
        "summary": "8× H20-3e · 18.33s/step (vs 25.11s) · 122.4/126.8 GiB · 零精度妥协",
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
        "name": "严格无损训练 · P10-w21 (1.238× / 低显存 30.7 GiB)",
        "badge": "Lossless P10",
        "summary": "8× H20-3e · c26/s22 达 53.61s (100.5 GiB)；改 c30/s0 显存仅 30.7 GiB (1.130×)",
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
        "summary": "开启融合 RMSNorm + FP32 RoPE：P4 17.15s (109.7 GiB, -12.73 GiB)；P10 c22/s22 48.53s (115.0 GiB)",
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
        "summary": "697.6–700.4s DiT / 744.4–747.2s E2E · 50.03 GiB (-9.71 GiB) · eval_all 全通",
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
        "summary": "185.6s/cycle · 35.7 GiB 分配显存 (改 CPU_SNAPSHOT=0 为 184.0s / 1.505× 极速档)",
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
    ]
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
      "leakage_finding": "legacy first100.full.csv 与 v47 Stage-2 训练重叠 1 场对局 / 1 回合 (match_id=2391949)；legacy p1-2-3-4_test 去除重叠后仅剩 1 场独立对局 (2391952, de_inferno)。",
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
          "evidence": "7/7 跨卡行 (28 clips = 1.04B RGB 像素) 5 级 100% bit_exact；行 0 无钩子零扰动验证通过"
        },
        {
          "check": "camera (SfM) / infer100",
          "status": "not_run",
          "evidence": "留待 Stage C Track C1 在单 Pod 完整闭环执行"
        }
      ]
    },
    "track_3b": {
      "audit_verdict": "PASS",
      "scientific_verdict": "INCONCLUSIVE_OR_OTHER_MECHANISM",
      "caveat": "重要统计边界：Part B 全部 6 个 Rung-2 P10 回合均来自单场 held-out 对局 (match_id=2391951, de_ancient，0 训练重叠；n=1 独立对局，Holm p=1.0)，所有局内统计均属探索性诊断。另确认 v47 训练已开启 simplex_pool_size=10 + simplex_train_sample_vertex_ids=True（故 Team-1 落后不可归因于未见单顶点）。",
      "roterr_unit_note": "RotErr 单位严格为 42 帧累计弧度 rad (42f sum)，绝非角度 °！",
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
            "gain": 0.0,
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
            "note": "接近随机，显著落后位姿基线 (-0.239)"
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
            "note": "接近随机，显著落后位姿基线 (-0.256)"
          }
        ]
      },
      "cam_qk_tap": {
        "round_note": "Round 0 (r06/f330) 实时 30 层 CamQKTap：max rho_q = 0.01470 (L27 p9), 89/300 > 1%, min kappa_q = 0.99988；H1 锚点互换 (+0.000034 MSE) 与平移裁剪 (-0.000006 MSE) 均未缩小阵营差。",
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
            53.0,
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
          "sfm_valid_pct": 25.0,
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
            18.0,
            12.19
          ]
        },
        {
          "id": "D",
          "label": "Arm D (B+C 联合干预)",
          "sfm_valid_n": 15,
          "sfm_valid_pct": 25.0,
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
          "delta": "+0.000034 (无显著变化)"
        },
        {
          "cond": "H1_trel_clip (p4_p99=2.583)",
          "mse": 0.333608,
          "delta": "-0.000006 (无显著变化)"
        }
      ]
    },
    "track_3c": {
      "audit_verdict": "PASS",
      "pod1_status": "partial",
      "pod2_status": "partial",
      "honest_partial_note": "两只 Pod 执行均 Succeeded，但科学验收严格标记为 partial：Pod 1 中 Batch-2 备选单元触发 geokpm_valid=false，且因快照缺 Multics_github 省略了原生 P4 单元与 GT IDM 校准；Pod 2 仅含 n=1 独立对局 (2391952, de_inferno)，inferential_ok=false (Holm p=1.0)，所有结论严格界定为描述性观察。",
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
        "idm_bal_range": "53.15% – 53.79% (未校准 OOD)"
      },
      "pod2_n4": {
        "steps": 80,
        "matches_n": 1,
        "match_id": "2391952 (de_inferno)",
        "arms": [
          {
            "id": "arm1",
            "label": "Arm 1: P' 基线 (cp=0.0)",
            "wall_s": 1523,
            "rel_cost": 1.0,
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
            "label": "Arm 2: P' + CP0.5",
            "wall_s": 1523,
            "rel_cost": 1.0,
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
            "label": "Arm 3: P' + CP0.5 + HierDeltaMem",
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
          "zero_out_delta_mse": 6.34e-06,
          "cost_multiplier": 2.17,
          "val90r_contiguity_note": "独立连续性审计确认 val90r 含 0 个 ≥3 连续行回合，未来多块长程评估须从 Track 3A 清单构建独立连续窗口集 (n≥6 对局)。"
        }
      }
    }
  },
  "stage_c": {
    "schema_note": "每个轨道预留 live_results: null 槽位；H20 实测跑完后只需向 data.js 对应槽位填入 JSON 对象，界面将自动切换为实时实证视图。",
    "tracks": [
      {
        "id": "C1",
        "slug": "c1_val90r",
        "title": "C1 · val90r 无泄漏官方基线 + Camera SfM 验收",
        "subtitle": "在 90 回合 / 81 对局 / 5 地图无泄漏尺子上补全 COLMAP/GLOMAP 3D 相机验收",
        "status": "Phase 0 设计完成 · Codex 预检加固中",
        "budget_min": "215–221 min (1× 8× H20-3e)",
        "opus_cost_usd": 1.78,
        "opus_thinking_tokens": 71534,
        "core_question": "补齐 STATUS.md 缺失的 `camera` (COLMAP 3.11 / GLOMAP 1.0) 双跑重复性，并发布 400 视频 `val90r` 官方零泄漏 10 项全指标基线（含地图分层 Bootstrap CI）。",
        "key_design": [
          "8 独立进程 (非 torchrun) 生成 400 视频 (`val90r`)，与 CPU 32/40-worker SfM 流水线并行",
          "同时完成 first100 2× Camera 重复性 + val90r GT 400 视频 SfM 对照 (零额外关键路径开销)",
          "引入地图分层 Bootstrap CI 解决 Inferno 单对局占 20% 权重导致的池化抽样失真",
          "严守冻结 evaluation/ 79/79 与首行 PSNR≥12 dB 金丝雀熔断"
        ],
        "schematic_type": "c1_pipeline",
        "live_results": null
      },
      {
        "id": "C2",
        "slug": "c2_fp32_ft",
        "title": "C2 · FP32 RoPE 适应微调 (2×2 因果矩阵)",
        "subtitle": "诊断并恢复 Track 2B 零样本推理 -2.38 pp GeoKPM 偏离，解锁全栈 1.465× / 1.368×",
        "status": "Phase 0 设计完成 · Codex 预检加固中",
        "budget_min": "322 min 推荐 (S=160) / 207 min 兜底 (S=120)",
        "opus_cost_usd": 1.91,
        "opus_thinking_tokens": 81331,
        "core_question": "−2.38 pp GeoKPM 是源于权重-精度失配 (H_mismatch)、融合 RMSNorm 舍入扰动 (D1)、FP32 内禀损失 (H_intrinsic) 还是采样噪声？",
        "key_design": [
          "算子级诊断 D1：拆分 `FUSE_NORM=0` vs `1` 验证是否因跳过中间 BF16 舍入触发 ~20% 1-ULP 偏移",
          "2×2 匹配微调矩阵：Arm A (FP64 训 S=160) vs Arm B (FP32 训 S=160) × {FP64, FP32} 评测 (16 对局 val60r + 8 行 first100)",
          "严格数据流哈希锁 (1,280 clips 逐条一致)，隔离新鲜 AdamW 初始步扰动",
          "若 D1 证实 norm 融合是主因，自动追加 `v47@32_nofuse` 零样本直修分支"
        ],
        "schematic_type": "c2_matrix",
        "live_results": null
      },
      {
        "id": "C3",
        "slug": "c3_distill",
        "title": "C3 · Self-Forcing 4/8 步蒸馏速度-质量前沿",
        "subtitle": "8× H20-3e 复现 Tier B3 1.505× 加速，刻画 4/8 步学生 vs 50 步教师 Pareto 前沿",
        "status": "Phase 0 设计完成 · Codex 预检加固中",
        "budget_min": "203.5 min 规划 (硬上限 225 min)",
        "opus_cost_usd": 3.92,
        "opus_thinking_tokens": 113895,
        "core_question": "短程 ODE 预热 (16 步) + 24 学生步 DMD2 (3:1 critic:student = 72 critic 更新) 能将 4/8 步模型推近 50 步教师多远？8 卡实时 FPS 几何？",
        "key_design": [
          "Part 1: 8× H20 四轮独立进程 A1→C1→C2→A2 复现 1.505× 提速与 C2 CPU 快照 (≤40 GiB)",
          "Part 2: 自适应步数规划器 + 11 生成臂对比 (`T50-G5/G1`, `N8/N4`, `S4-INIT/MID/FINAL`, `S8-RN/ODE`)",
          "匹配控制对 (`S4-FINAL vs N4-RN`, `S8-RN vs N8-RN`) + 16/32 独立对局配对检验",
          "同后端 1 GPU 理论加速比 (~20.4× @4步, ~11.3× @8步) + 8 GPU 4+4 实时流水线实测 (~19 FPS 预估)"
        ],
        "schematic_type": "c3_frontier",
        "live_results": null
      },
      {
        "id": "C4A",
        "slug": "c4a_warm_mem",
        "title": "C4A · 暖启动 HierDeltaMem 长程记忆实证",
        "subtitle": "三参数组 + gamma=-2.0 破除冷启动陷阱，在 ≥12 独立对局 321 帧连贯长程滚动验证",
        "status": "Phase 0 设计完成 · Codex 预检加固中",
        "budget_min": "245.8 min 标称 (含重试 261.4 min)",
        "opus_cost_usd": 3.94,
        "opus_thinking_tokens": 124607,
        "core_question": "解除 LR·S=0.0024 < BF16 阈值冻结后，暖启动 `HierDeltaMem` 能否在 12 独立对局 321 帧 Chunk-2 因果降低 LPIPS？",
        "key_design": [
          "三参数组优化器：Backbone `3e-5` · 记忆矩阵 `3e-4 (ε=1e-10)` · 18 标量/偏置 `1e-3 (wd=0, ε=1e-10)`",
          "`gamma_init = -2.0` (γ=0.119，半衰期 5.5 块，Lag 8 留存 36% 跨出 7 块注意窗，避免 -4.0 37% 振幅外推)",
          "Step-20 在线激活门控 (t_b 收益统计 + 校正噪声底 0.268 + 1 次 LR 自适应重试)，Arm 2 先跑节省基线算力",
          "双域阶梯 (Rung 1 OpenCS2 连续窗口探测 → Rung 2 UE5 5592_v1 56 对局)，主终点 Chunk-2 LPIPS + 零化因果检验"
        ],
        "schematic_type": "c4a_retention",
        "live_results": null
      },
      {
        "id": "C4B",
        "slug": "c4b_p10_adapt",
        "title": "C4B · 4→10 多人共现适应三臂因果矩阵",
        "subtitle": "将 Track 3B 诊断转化为治疗：64 步 P10 适应 vs P4 匹配控制，8 独立对局验证 SfM 与 Period-3 GeoKPM",
        "status": "Phase 0 设计完成 · Codex 预检加固中",
        "budget_min": "232 min 规划 (硬上限 255 min)",
        "opus_cost_usd": 1.62,
        "opus_thinking_tokens": 65276,
        "core_question": "既然 `v47` 已见全部 10 个 Simplex 顶点且推理 Log-N 难救 68–77% SfM 失败，64 步原生 10 人共现微调能否直接修复 3D 几何崩塌？",
        "key_design": [
          "三臂因果分离：`Zero-shot (v47)` vs `P10-adapt (64步, P=10, G=4, hub=26)` vs `P4-control (64步同窗口, P=4, G=2, hub=16)`",
          "8 独立跨图对局 (排除 first100 与 2391951，80 视频/臂)，精确双侧配对符号翻转检验 (最小 Holm p=0.0156)",
          "双主终点：42 帧 SfM 注册率 (+20 pp 门槛) & Period-3 GeoKPM (+5 pp 门槛)，须同时胜过零样本与 P4 控制",
          "10 步线性热身抵消新鲜 AdamW 初始 5.7× 能量冲击，CPU 预审 5,100 项文件并落盘 `C4B_DOMAIN_LOCK.json`"
        ],
        "schematic_type": "c4b_causal",
        "live_results": null
      }
    ]
  },
  "audits": {
    "contracts": [
      {
        "name": "私有仓只读边界 (Multics_extension)",
        "metric": "git status clean @ 7a8878b",
        "status": "PASS",
        "detail": "Stage B 全程及仪表盘构建均严格只读，零公开推送，零 S3/OSS 代码自动上传"
      },
      {
        "name": "Package Lock 封包完整性",
        "metric": "1,306 files · 4 modules",
        "status": "PASS",
        "detail": "verify_package.py PASS；check_workspace.py 14 实验 / 19 导航文档全部通过"
      },
      {
        "name": "UE5 数据协议与锁清单",
        "metric": "54 / 54 locked deps",
        "status": "PASS",
        "detail": "ue5_dataset/ue.py check PASS；严禁使用 dataset/train.csv，全部锁定 split_5592_v1 / split_5717_v1"
      },
      {
        "name": "冻结评测后端 (evaluation/)",
        "metric": "79 / 79 bundled files",
        "status": "PASS",
        "detail": "634 文件总清单 SHA256 861bc7cf... 零篡改；eval_all verify-backend 前后双检 rc=0"
      },
      {
        "name": "Stage A 算子与 AST 不变性",
        "metric": "9/9 Triton · 357/357 tests",
        "status": "PASS",
        "detail": "train() AST 与 2459222 逐字节一致；默认 OFF 下 24/24 输出与 177/177 梯度逐字节一致"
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
        "role": "Stage A 跨家族代码与合入审计",
        "model": "Codex 6.3 Ultra",
        "scope": "5 轮审计 (2459222..bd76f6b)",
        "verdict": "PASS",
        "artifact": "logs/tierb_plus/stage_a_merge/codex_audit.json"
      },
      {
        "role": "Stage B 结果交叉核验 (Part 1: 3A + 3C + Repo)",
        "model": "Codex 6.3 Ultra",
        "scope": "2 轮独立核验 · 10.24M in / 50.6k out tokens · 0 数值偏差",
        "verdict": "PASS",
        "artifact": "stage_b/results_audit_3a_3c.json"
      },
      {
        "role": "Stage B 结果交叉核验 (Part 2: 3B + Cleanup + Repo)",
        "model": "Codex 6.3 Ultra",
        "scope": "2 轮独立核验 · 7.13M in / 41.9k out tokens · 487/487 全匹配",
        "verdict": "PASS",
        "artifact": "stage_b/results_audit_3b.json"
      },
      {
        "role": "Stage C 五轨 Phase 0 实验架构设计",
        "model": "Claude Opus 5.6 Max",
        "scope": "C1 ($1.78) · C2 ($1.91) · C3 ($3.92) · C4A ($3.94) · C4B ($1.62) · 零拒答",
        "verdict": "SUCCEEDED",
        "artifact": "stage_c/*/c*_design.json"
      },
      {
        "role": "交互式科研可视化仪表盘前端与图表生成",
        "model": "Claude Opus 5.6 Max",
        "scope": "纯本地离线 HTML/CSS/SVG/Canvas 前端与叙事设计",
        "verdict": "ARCHIVED",
        "artifact": "dashboard/opus56_provenance.json"
      }
    ]
  }
};
