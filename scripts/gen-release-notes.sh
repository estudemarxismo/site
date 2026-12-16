#!/usr/bin/env bash
#
# gen-release-notes.sh — gera as notas de uma Release a partir dos commits
# reais do intervalo <last_tag>..HEAD, agrupados por tipo de Conventional
# Commit (feat, fix, docs, ci, chore, refactor, test, ...).
#
# Por que existe: `gh release create --generate-notes` monta as notas a partir
# de Pull Requests mergeados + lista de contribuidores (API
# `releases/generate-notes`). Este repositório usa commits diretos em `main`
# (0 PRs), então `--generate-notes` produz um corpo vazio (só o link
# "Full Changelog"). Este script depende apenas do próprio `git log`, é
# determinístico e não introduz dependência externa de supply chain.
#
# Uso:
#   gen-release-notes.sh <last_tag|-> <next_version> <output_file> <repo_slug>
#
#   <last_tag>      Tag anterior (ex.: v0.1.0). Use "-" (ou vazio) para a
#                   PRIMEIRA release — sem tag anterior: todo o histórico
#                   alcançável a partir de HEAD é incluído.
#   <next_version>  Versão sendo publicada (ex.: v0.1.1) — usada no link final.
#   <output_file>   Arquivo Markdown de saída (vai para
#                   `gh release create ... --notes-file`).
#   <repo_slug>     owner/repo (ex.: estudemarxismo/site).
#
# Códigos de saída:
#   0 = notas geradas no <output_file>
#   3 = intervalo vazio (nenhum commit desde a última tag) — o workflow aborta
#       com mensagem explícita em vez de publicar uma release com corpo estranho.

set -euo pipefail

last_tag="${1:--}"
next_version="${2:?uso: gen-release-notes.sh <last_tag|-> <next_version> <output_file> <repo_slug>}"
output_file="${3:?uso: gen-release-notes.sh <last_tag|-> <next_version> <output_file> <repo_slug>}"
repo_slug="${4:?uso: gen-release-notes.sh <last_tag|-> <next_version> <output_file> <repo_slug>}"

# Primeira release (sem tag anterior) → todo o histórico; caso contrário, o
# intervalo desde a última tag.
if [ -z "${last_tag}" ] || [ "${last_tag}" = "-" ]; then
  range="HEAD"
  first_release=1
else
  range="${last_tag}..HEAD"
  first_release=0
fi

# Ordem de exibição das seções (rótulos em PT-BR). Tipos desconhecidos → other.
order=(feat fix perf refactor docs ci build test style chore revert other)
label_of() {
  case "$1" in
    feat)     echo "Funcionalidades" ;;
    fix)      echo "Correções" ;;
    perf)     echo "Performance" ;;
    refactor) echo "Refatoração" ;;
    docs)     echo "Documentação" ;;
    ci)       echo "CI/CD & Deploy" ;;
    build)    echo "Build" ;;
    test)     echo "Testes" ;;
    style)    echo "Estilo" ;;
    chore)    echo "Manutenção" ;;
    revert)   echo "Reversões" ;;
    *)        echo "Outros" ;;
  esac
}

tmpdir="$(mktemp -d)"
trap 'rm -rf "${tmpdir}"' EXIT

total=0
# `|| [ -n ... ]` garante o processamento da última linha (git log não emite
# newline final em --pretty=format:).
while IFS= read -r line || [ -n "${line}" ]; do
  [ -n "${line}" ] || continue
  IFS=$'\x1f' read -r sha subject <<< "${line}"

  type="other"; scope=""; desc="${subject}"
  # Conventional Commits: type(scope)!: subject
  if [[ "${subject}" =~ ^([a-zA-Z]+)(\(([^()]*)\))?(!)?:[[:space:]]+(.*)$ ]]; then
    type="$(printf '%s' "${BASH_REMATCH[1]}" | tr '[:upper:]' '[:lower:]')"
    scope="${BASH_REMATCH[3]}"
    desc="${BASH_REMATCH[5]}"
  fi

  case " ${order[*]} " in
    *" ${type} "*) : ;;
    *) type="other" ;;
  esac

  entry="- "
  [ -n "${scope}" ] && entry+="**${scope}**: "
  entry+="${desc} (\`${sha}\`)"
  printf '%s\n' "${entry}" >> "${tmpdir}/${type}"
  total=$((total + 1))
done < <(git log --no-merges --pretty=format:'%h%x1f%s' "${range}")

if [ "${total}" -eq 0 ]; then
  echo "Intervalo '${range}' vazio: nenhum commit desde a última tag — nada para versionar." >&2
  exit 3
fi

if [ "${first_release}" -eq 1 ]; then
  origem="histórico completo (primeira release, sem tag anterior)"
  changelog="https://github.com/${repo_slug}/commits/${next_version}"
else
  origem="intervalo ${last_tag}..HEAD"
  changelog="https://github.com/${repo_slug}/compare/${last_tag}...${next_version}"
fi

{
  echo "> Notas geradas automaticamente a partir dos commits reais (Conventional Commits)"
  echo "> do ${origem}. ${total} commits · repositório \`${repo_slug}\`."
  echo
  for t in "${order[@]}"; do
    f="${tmpdir}/${t}"
    [ -s "${f}" ] || continue
    count="$(wc -l < "${f}" | tr -d '[:space:]')"
    printf '### %s (%s)\n\n' "$(label_of "${t}")" "${count}"
    cat "${f}"
    printf '\n'
  done
  printf '**Full Changelog**: %s\n' "${changelog}"
} > "${output_file}"

echo "Notas geradas em ${output_file} (${total} commits)."
