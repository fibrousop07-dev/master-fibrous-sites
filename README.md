# master-fibrous-sites

A Claude Code skill that turns a plain-language business brief into a finished website. It researches real references, offers a few concepts and palettes, builds only the one you pick, sorts out the assets (generated, stock or your own), then polishes and tests the result.

## Install

Two steps.

```bash
git clone https://github.com/fibrousop07-dev/master-fibrous-sites.git
cd master-fibrous-sites
```

Then run the installer for your system:

```bash
./install.sh            # macOS, Linux, Git Bash
```
```powershell
.\install.ps1           # Windows PowerShell
```

The installer copies the skill into `~/.claude/skills` and then asks if you also want:

- [awesome-frontend-skills](https://github.com/fibrousop07-dev/awesome-frontend-skills) – GSAP, design polish, accessibility and the router skill
- [site-glow-up-skills](https://github.com/fibrousop07-dev/site-glow-up-skills) – the polish pass the skill can run at the end

Say no to both and you get just this skill. Pass `--all` (or `-All` on Windows) to accept everything without prompts.

Restart Claude Code and run `/master-fibrous-sites a short description of the business`.

## How it builds

Every build runs five phases. The details are in `skills/master-fibrous-sites/references/five-phase-craft.md`.

1. **Direction and anti-slop rules.** Equal margins, one idea per screen, a fluid type scale, design tokens, and a list of banned template patterns, adapted from [Taste Skill](https://github.com/Leonxlnx/taste-skill).
2. **Component sourcing from [21st.dev](https://21st.dev).** Search for complex standard pieces and build the signature ones. Every pulled component is remapped to the project's colours, fonts and spacing before it is merged.
3. **GSAP motion.** `useGSAP`, ScrollTrigger scrub and pin, SplitText reveals, cleanup on unmount, and a reduced-motion state for every sequence.
4. **3D only when it serves the brand.** [ThreeUI](https://threeui.com) or React Three Fiber, with the pixel ratio capped at 2, full disposal, and a poster fallback on mobile.
5. **Visual finish gate.** A browser check at 1440, 820 and 390px for margins, nav readability, clipped text, broken sections and consistent tokens.

## Optional tools

None of these are required. The skill works without them and uses them when they're set up.

```bash
# 21st.dev MCP: create a key at https://21st.dev/mcp, then paste it into the config this writes
npx @21st-dev/cli@latest init --client claude --write

# Taste Skill
npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"

# ThreeUI, per project
npm i @designcodeio/threeui three @react-three/fiber @react-three/drei
```

## Notes

The build stage also uses `impeccable` and `animejs` if they're installed. Those belong to other authors, so grab them from their own repos.

## License

MIT
