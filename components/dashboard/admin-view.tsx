'use client'

import { useLanguage } from '@/components/language-provider'
import { Loader } from '@/components/ui/loader'
import { isValidSignupDateRange } from '@/lib/acquisition'
import {
  useAdminFeedback,
  useAdminSignupsBySource,
  useAdminStats,
  useAdminUsers,
} from '@/lib/queries'
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  MessageSquareHeart,
  UserPlus,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { Cell, Pie, PieChart } from 'recharts'

import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '../ui/chart'
import { Input } from '../ui/input'
import { SortableTableHead } from '../ui/sortable-table-head'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: number
}) {
  return (
    <Card>
      <CardHeader className="flex min-h-10 flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{label}</CardTitle>
        <Icon className="text-muted-foreground h-4 w-4" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value.toLocaleString()}</div>
      </CardContent>
    </Card>
  )
}

function daysAgoIso(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)
}

function SignupsBySourceCard() {
  const { t } = useLanguage()
  const [from, setFrom] = useState(() => daysAgoIso(29))
  const [to, setTo] = useState(() => daysAgoIso(0))
  const rangeIsValid = isValidSignupDateRange(from, to)
  const { data, isLoading, isError } = useAdminSignupsBySource(
    from,
    to,
    rangeIsValid
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('admin.signupsBySource')}</CardTitle>
        <CardDescription>{t('admin.signupsBySourceDesc')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            {t('admin.from')}
            <Input
              type="date"
              value={from}
              max={to}
              onChange={(e) => e.target.value && setFrom(e.target.value)}
              className="w-auto"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            {t('admin.to')}
            <Input
              type="date"
              value={to}
              min={from}
              onChange={(e) => e.target.value && setTo(e.target.value)}
              className="w-auto"
            />
          </label>
        </div>

        {!rangeIsValid ? (
          <p className="text-destructive text-sm">{t('admin.invalidRange')}</p>
        ) : isError ? (
          <p className="text-destructive text-sm">
            {t('admin.signupsBySourceFailed')}
          </p>
        ) : isLoading || !data ? (
          <Loader className="m-auto" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('admin.source')}</TableHead>
                <TableHead className="text-right">
                  {t('admin.signups')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rows.map((row) => (
                <TableRow key={row.source ?? ''}>
                  <TableCell>{row.source ?? t('admin.noUtmSource')}</TableCell>
                  <TableCell className="text-right">
                    {row.signups.toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell className="text-muted-foreground">
                  {t('admin.unattributed')}
                </TableCell>
                <TableCell className="text-muted-foreground text-right">
                  {data.unattributed.toLocaleString()}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">
                  {t('admin.totalSignups')}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {data.total.toLocaleString()}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

function MetricsTab() {
  const { t } = useLanguage()
  const { data: stats, isLoading } = useAdminStats()

  if (isLoading || !stats) return <Loader className="m-auto" />

  const distribution = [
    { name: t('admin.free'), value: stats.freeUsers, fill: 'var(--chart-2)' },
    { name: t('admin.pro'), value: stats.proUsers, fill: 'var(--chart-1)' },
  ].filter((entry) => entry.value > 0)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label={t('admin.totalUsers')}
          value={stats.totalUsers}
        />
        <StatCard
          icon={UserPlus}
          label={t('admin.newUsers30d')}
          value={stats.newUsers30d}
        />
        <StatCard
          icon={CreditCard}
          label={t('admin.totalAccounts')}
          value={stats.totalAccounts}
        />
        <StatCard
          icon={CreditCard}
          label={t('admin.totalTransactions')}
          value={stats.totalTransactions}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.planDistribution')}</CardTitle>
          <CardDescription>{t('admin.planDistributionDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <ChartContainer
              config={{}}
              className="mx-auto aspect-square max-h-56 w-full sm:w-1/2"
            >
              <PieChart>
                <ChartTooltip
                  content={<ChartTooltipContent nameKey="name" />}
                />
                <Pie
                  data={distribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  strokeWidth={2}
                >
                  {distribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="w-full space-y-2 sm:w-1/2">
              {distribution.map((entry) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.fill }}
                    />
                    {entry.name}
                  </div>
                  <span className="text-muted-foreground">
                    {entry.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <SignupsBySourceCard />
    </div>
  )
}

function UsersTab() {
  const { t } = useLanguage()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading } = useAdminUsers(page, search)
  const [sort, setSort] = useState<
    'name' | 'email' | 'plan' | 'role' | 'accounts'
  >('name')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  const sortedUsers = data?.users
    ? [...data.users].sort((a, b) => {
        const aValue = sort === 'accounts' ? a._count.accounts : a[sort]
        const bValue = sort === 'accounts' ? b._count.accounts : b[sort]
        const difference =
          typeof aValue === 'number' && typeof bValue === 'number'
            ? aValue - bValue
            : String(aValue).localeCompare(String(bValue))
        return sortDirection === 'asc' ? difference : -difference
      })
    : []

  const toggleSort = (key: typeof sort) => {
    if (sort === key)
      setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'))
    else {
      setSort(key)
      setSortDirection('asc')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Input
        placeholder={t('admin.searchUsers')}
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setPage(1)
        }}
        className="max-w-sm"
      />

      {isLoading || !data ? (
        <Loader className="m-auto" />
      ) : (
        <>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableTableHead
                    active={sort === 'name'}
                    direction={sortDirection}
                    onSort={() => toggleSort('name')}
                  >
                    {t('admin.name')}
                  </SortableTableHead>
                  <SortableTableHead
                    active={sort === 'email'}
                    direction={sortDirection}
                    onSort={() => toggleSort('email')}
                  >
                    {t('admin.email')}
                  </SortableTableHead>
                  <SortableTableHead
                    active={sort === 'plan'}
                    direction={sortDirection}
                    onSort={() => toggleSort('plan')}
                  >
                    {t('admin.plan')}
                  </SortableTableHead>
                  <SortableTableHead
                    active={sort === 'role'}
                    direction={sortDirection}
                    onSort={() => toggleSort('role')}
                  >
                    {t('admin.role')}
                  </SortableTableHead>
                  <SortableTableHead
                    active={sort === 'accounts'}
                    direction={sortDirection}
                    onSort={() => toggleSort('accounts')}
                  >
                    {t('admin.accounts')}
                  </SortableTableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.email}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={user.plan === 'PRO' ? 'default' : 'secondary'}
                      >
                        {user.plan === 'PRO' ? t('admin.pro') : t('admin.free')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{user.role}</Badge>
                    </TableCell>
                    <TableCell>{user._count.accounts}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-muted-foreground text-sm">
              {t('admin.pageOf', {
                page: data.page,
                totalPages: data.totalPages,
              })}
            </p>
            <div className="flex gap-2">
              <Button
                size="icon"
                variant="outline"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function FeedbackTab() {
  const { t } = useLanguage()
  const { data: feedback, isLoading } = useAdminFeedback()

  if (isLoading || !feedback) return <Loader className="m-auto" />

  if (feedback.length === 0) {
    return (
      <div className="bg-card text-card-foreground border-border shadow-soft flex flex-col items-center justify-center rounded-2xl border py-12 text-center">
        <MessageSquareHeart className="text-muted-foreground/40 mb-4 h-16 w-16" />
        <p className="text-muted-foreground">{t('admin.noFeedback')}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {feedback.map((item) => (
        <Card key={item.id}>
          <CardContent className="pt-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-medium">{item.name || item.user.name}</p>
              <p className="text-muted-foreground text-xs">
                {new Date(item.createdAt).toLocaleDateString()}
              </p>
            </div>
            <p className="text-muted-foreground mb-2 text-xs">
              {item.user.email}
            </p>
            <p className="text-sm whitespace-pre-wrap">{item.message}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function AdminView() {
  const { t } = useLanguage()

  return (
    <div className="flex w-full flex-col gap-4 rounded-md p-4 md:mt-4 md:w-11/12 md:p-8">
      <h1 className="text-2xl font-bold">{t('nav.admin')}</h1>
      <Tabs defaultValue="metrics">
        <TabsList>
          <TabsTrigger value="metrics">{t('admin.metrics')}</TabsTrigger>
          <TabsTrigger value="users">{t('admin.users')}</TabsTrigger>
          <TabsTrigger value="feedback">{t('admin.feedback')}</TabsTrigger>
        </TabsList>
        <TabsContent value="metrics">
          <MetricsTab />
        </TabsContent>
        <TabsContent value="users">
          <UsersTab />
        </TabsContent>
        <TabsContent value="feedback">
          <FeedbackTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
